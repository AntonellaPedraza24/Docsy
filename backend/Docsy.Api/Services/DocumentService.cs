using System.Text;
using System.Text.Json;
using System.ComponentModel.DataAnnotations;
using Docsy.Api.Data;
using Docsy.Api.DTOs;
using Docsy.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace Docsy.Api.Services;

public sealed class DocumentService(DocsyDbContext db)
{
    private const int MaxContentBytes = 1_048_576;
    private const int MaxImportBytes = 1_048_576;
    private const string EmptyContent = """{"type":"doc","content":[{"type":"paragraph"}]}""";

    public async Task<List<DemoUserDto>> GetDemoUsersAsync() =>
        await db.Users.AsNoTracking()
            .OrderBy(user => user.Id)
            .Select(user => new DemoUserDto(user.Id, user.DisplayName, user.Email))
            .ToListAsync();

    public async Task<List<DocumentDto>> ListAsync(int userId, string view, string? search)
    {
        var normalizedSearch = search?.Trim();
        var query = db.Documents.AsNoTracking().Include(document => document.Owner).AsQueryable();

        if (view == "owned")
        {
            query = query.Where(document => document.OwnerId == userId);
        }
        else if (view == "shared")
        {
            query = query.Where(document =>
                document.OwnerId != userId &&
                document.Shares.Any(share => share.UserId == userId));
        }
        else
        {
            throw new ApiException(400, "Vista inválida", "Usá view=owned o view=shared.");
        }

        if (!string.IsNullOrWhiteSpace(normalizedSearch))
            query = query.Where(document => document.Title.Contains(normalizedSearch));

        var documents = await query.OrderByDescending(document => document.UpdatedAt).ToListAsync();
        var shares = view == "shared"
            ? await db.DocumentShares.AsNoTracking()
                .Where(share => share.UserId == userId)
                .ToDictionaryAsync(share => share.DocumentId, share => share.Permission)
            : new Dictionary<int, string>();

        return documents.Select(document => ToDto(
            document,
            null,
            view == "owned" ? "owner" : shares[document.Id])).ToList();
    }

    public async Task<DocumentDto> GetAsync(int userId, int id)
    {
        var document = await db.Documents.AsNoTracking()
            .Include(item => item.Owner)
            .FirstOrDefaultAsync(item => item.Id == id);
        if (document is null)
            throw NotFound();

        var permission = await GetPermissionAsync(document, userId);
        return ToDto(document, ParseContent(document.ContentJson), permission);
    }

    public async Task<DocumentDto> CreateAsync(int userId, CreateDocumentRequest request)
    {
        var title = ValidateTitle(request.Title ?? "Documento sin título");
        var content = request.Content is null ? EmptyContent : ValidateContent(request.Content.Value);
        var now = DateTime.UtcNow;
        var document = new Document
        {
            Title = title,
            ContentJson = content,
            OwnerId = userId,
            CreatedAt = now,
            UpdatedAt = now,
            Version = 1
        };

        db.Documents.Add(document);
        await db.SaveChangesAsync();
        await db.Entry(document).Reference(item => item.Owner).LoadAsync();
        return ToDto(document, ParseContent(document.ContentJson), "owner");
    }

    public async Task<DocumentDto> UpdateAsync(int userId, int id, UpdateDocumentRequest request, HttpContext context)
    {
        if (request.ExpectedVersion < 1)
            throw new ApiException(400, "Versión inválida", "expectedVersion debe ser un entero positivo.");
        if (request.Title is null && request.Content is null)
            throw new ApiException(400, "Sin cambios", "Incluí un título o contenido para actualizar.");

        var document = await db.Documents.AsNoTracking()
            .Include(item => item.Owner)
            .FirstOrDefaultAsync(item => item.Id == id);
        if (document is null)
            throw NotFound();

        var permission = await GetPermissionAsync(document, userId);
        if (request.Title is not null && permission != "owner")
            throw new ApiException(403, "Permiso insuficiente", "Solo el propietario puede cambiar el título.");
        if (request.Content is not null && permission == "read")
            throw new ApiException(403, "Permiso insuficiente", "Tenés acceso de lectura, pero no podés editar el documento.");

        var title = request.Title is null ? document.Title : ValidateTitle(request.Title);
        var content = request.Content is null ? document.ContentJson : ValidateContent(request.Content.Value);
        var updatedAt = DateTime.UtcNow;

        var updated = await db.Documents
            .Where(item => item.Id == id && item.Version == request.ExpectedVersion)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(item => item.Title, title)
                .SetProperty(item => item.ContentJson, content)
                .SetProperty(item => item.UpdatedAt, updatedAt)
                .SetProperty(item => item.Version, item => item.Version + 1));

        if (updated == 0)
        {
            var currentVersion = await db.Documents.AsNoTracking()
                .Where(item => item.Id == id)
                .Select(item => (int?)item.Version)
                .FirstOrDefaultAsync();
            if (currentVersion is null)
                throw NotFound();
            context.Items["CurrentVersion"] = currentVersion.Value;
            throw new ApiException(409, "Conflicto de versión",
                "El documento cambió desde que lo abriste. Recargá la versión actual antes de guardar.");
        }

        document.Title = title;
        document.ContentJson = content;
        document.UpdatedAt = updatedAt;
        document.Version++;
        return ToDto(document, ParseContent(content), permission);
    }

    public async Task<List<DocumentShareDto>> GetSharesAsync(int userId, int documentId)
    {
        var document = await db.Documents.AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == documentId);
        if (document is null)
            throw NotFound();
        await EnsureOwnerAsync(document, userId);

        return await db.DocumentShares.AsNoTracking()
            .Where(share => share.DocumentId == documentId)
            .Include(share => share.User)
            .OrderBy(share => share.User.DisplayName)
            .Select(share => new DocumentShareDto(
                new DemoUserDto(share.User.Id, share.User.DisplayName, share.User.Email),
                share.Permission,
                share.CreatedAt))
            .ToListAsync();
    }

    public async Task<DocumentShareDto> ShareAsync(int userId, int documentId, ShareDocumentRequest request)
    {
        var document = await db.Documents.FirstOrDefaultAsync(item => item.Id == documentId);
        if (document is null)
            throw NotFound();
        await EnsureOwnerAsync(document, userId);

        var email = request.Email?.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email) || !new EmailAddressAttribute().IsValid(email))
            throw new ApiException(400, "Email inválido", "Ingresá un email válido de usuario demo.");
        if (request.Permission is not ("read" or "edit"))
            throw new ApiException(400, "Permiso inválido", "El permiso debe ser read o edit.");

        var target = await db.Users.FirstOrDefaultAsync(user => user.Email == email);
        if (target is null)
            throw new ApiException(404, "Usuario no encontrado", "El email no corresponde a un usuario demo.");
        if (target.Id == userId)
            throw new ApiException(400, "Operación inválida", "No podés compartir el documento con su propietario.");

        var share = await db.DocumentShares
            .FirstOrDefaultAsync(item => item.DocumentId == documentId && item.UserId == target.Id);
        if (share is null)
        {
            share = new DocumentShare
            {
                DocumentId = documentId,
                UserId = target.Id,
                Permission = request.Permission,
                CreatedAt = DateTime.UtcNow
            };
            db.DocumentShares.Add(share);
        }
        else
        {
            share.Permission = request.Permission;
        }

        await db.SaveChangesAsync();
        return new DocumentShareDto(
            new DemoUserDto(target.Id, target.DisplayName, target.Email),
            share.Permission,
            share.CreatedAt);
    }

    public async Task RevokeShareAsync(int userId, int documentId, int targetUserId)
    {
        var document = await db.Documents.AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == documentId);
        if (document is null)
            throw NotFound();
        await EnsureOwnerAsync(document, userId);

        var share = await db.DocumentShares
            .FirstOrDefaultAsync(item => item.DocumentId == documentId && item.UserId == targetUserId);
        if (share is null)
            throw new ApiException(404, "Acceso no encontrado", "No existe un acceso compartido para ese usuario.");

        db.DocumentShares.Remove(share);
        await db.SaveChangesAsync();
    }

    public async Task<ImportDocumentDto> ImportAsync(IFormFile? file)
    {
        if (file is null || file.Length == 0)
            throw new ApiException(400, "Archivo vacío", "Seleccioná un archivo TXT o Markdown con contenido.");
        if (file.Length > MaxImportBytes)
            throw new ApiException(413, "Archivo demasiado grande", "El tamaño máximo permitido es 1 MB.");

        var extension = Path.GetExtension(Path.GetFileName(file.FileName)).ToLowerInvariant();
        if (extension is not (".txt" or ".md" or ".markdown"))
            throw new ApiException(415, "Formato no admitido", "Solo se permiten archivos .txt, .md o .markdown.");

        await using var stream = file.OpenReadStream();
        using var reader = new StreamReader(stream, new UTF8Encoding(false, true));
        string text;
        try
        {
            text = await reader.ReadToEndAsync();
        }
        catch (DecoderFallbackException)
        {
            throw new ApiException(400, "Codificación inválida", "El archivo debe estar codificado como UTF-8.");
        }

        if (string.IsNullOrWhiteSpace(text))
            throw new ApiException(400, "Archivo vacío", "El archivo no contiene texto para importar.");

        var fileName = Path.GetFileName(file.FileName);
        var title = Path.GetFileNameWithoutExtension(fileName).Trim();
        if (string.IsNullOrWhiteSpace(title))
            title = "Documento importado";

        return new ImportDocumentDto(fileName, title[..Math.Min(title.Length, 120)], text);
    }

    private async Task<string> GetPermissionAsync(Document document, int userId)
    {
        if (document.OwnerId == userId)
            return "owner";

        var permission = await db.DocumentShares.AsNoTracking()
            .Where(share => share.DocumentId == document.Id && share.UserId == userId)
            .Select(share => share.Permission)
            .FirstOrDefaultAsync();
        return permission ?? throw NotFound();
    }

    private async Task EnsureOwnerAsync(Document document, int userId)
    {
        if (await GetPermissionAsync(document, userId) != "owner")
            throw new ApiException(403, "Permiso insuficiente", "Solo el propietario puede administrar los accesos.");
    }

    private static string ValidateTitle(string title)
    {
        var trimmed = title.Trim();
        if (trimmed.Length is 0 or > 120)
            throw new ApiException(400, "Título inválido", "El título debe tener entre 1 y 120 caracteres.");
        return trimmed;
    }

    private static string ValidateContent(JsonElement content)
    {
        var raw = content.GetRawText();
        if (Encoding.UTF8.GetByteCount(raw) > MaxContentBytes)
            throw new ApiException(413, "Documento demasiado grande", "El contenido máximo permitido es 1 MB.");

        try
        {
            using var parsed = JsonDocument.Parse(raw, new JsonDocumentOptions { MaxDepth = 32 });
            if (parsed.RootElement.ValueKind != JsonValueKind.Object ||
                !parsed.RootElement.TryGetProperty("type", out var type) ||
                type.ValueKind != JsonValueKind.String ||
                type.GetString() != "doc")
                throw new JsonException();
        }
        catch (JsonException)
        {
            throw new ApiException(400, "Contenido inválido", "El contenido debe ser JSON válido de un documento TipTap.");
        }

        return raw;
    }

    private static JsonElement ParseContent(string content)
    {
        using var document = JsonDocument.Parse(content);
        return document.RootElement.Clone();
    }

    private static DocumentDto ToDto(Document document, JsonElement? content, string permission) =>
        new(
            document.Id,
            document.Title,
            content,
            new DemoUserDto(document.Owner.Id, document.Owner.DisplayName, document.Owner.Email),
            permission,
            document.UpdatedAt,
            document.Version);

    private static ApiException NotFound() =>
        new(404, "Documento no encontrado", "El documento no existe o no tenés acceso.");
}

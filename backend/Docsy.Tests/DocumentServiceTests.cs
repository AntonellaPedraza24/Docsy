using System.Text.Json;
using Docsy.Api.Data;
using Docsy.Api.DTOs;
using Docsy.Api.Entities;
using Docsy.Api.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Docsy.Tests;

public sealed class DocumentServiceTests
{
    [Fact]
    public async Task ReadShareCannotUpdateAndStaleVersionIsRejected()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        var options = new DbContextOptionsBuilder<DocsyDbContext>().UseSqlite(connection).Options;
        await using var db = new DocsyDbContext(options);
        await db.Database.EnsureCreatedAsync();
        db.Users.AddRange(
            new User { Id = 1, Email = "owner@docsy.demo", DisplayName = "Owner" },
            new User { Id = 2, Email = "reader@docsy.demo", DisplayName = "Reader" });
        await db.SaveChangesAsync();

        var service = new DocumentService(db);
        var content = JsonDocument.Parse("""{"type":"doc","content":[{"type":"paragraph"}]}""").RootElement.Clone();
        var created = await service.CreateAsync(1, new CreateDocumentRequest("Notes", content));
        var invalidEmail = await Assert.ThrowsAsync<ApiException>(() =>
            service.ShareAsync(1, created.Id, new ShareDocumentRequest("not-an-email", "read")));
        Assert.Equal(StatusCodes.Status400BadRequest, invalidEmail.StatusCode);
        await service.ShareAsync(1, created.Id, new ShareDocumentRequest("reader@docsy.demo", "read"));

        var forbidden = await Assert.ThrowsAsync<ApiException>(() =>
            service.UpdateAsync(2, created.Id, new UpdateDocumentRequest(null, content, created.Version), new DefaultHttpContext()));
        Assert.Equal(StatusCodes.Status403Forbidden, forbidden.StatusCode);

        var updated = await service.UpdateAsync(1, created.Id,
            new UpdateDocumentRequest(null, content, created.Version), new DefaultHttpContext());
        Assert.Equal(created.Version + 1, updated.Version);

        var context = new DefaultHttpContext();
        var conflict = await Assert.ThrowsAsync<ApiException>(() =>
            service.UpdateAsync(1, created.Id, new UpdateDocumentRequest(null, content, created.Version), context));
        Assert.Equal(StatusCodes.Status409Conflict, conflict.StatusCode);
        Assert.Equal(updated.Version, context.Items["CurrentVersion"]);
        Assert.Equal(updated.Version, (await service.GetAsync(1, created.Id)).Version);
    }

    [Fact]
    public async Task EditShareCanUpdateContentButCannotRename()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:");
        await connection.OpenAsync();
        var options = new DbContextOptionsBuilder<DocsyDbContext>().UseSqlite(connection).Options;
        await using var db = new DocsyDbContext(options);
        await db.Database.EnsureCreatedAsync();
        db.Users.AddRange(
            new User { Id = 1, Email = "owner@docsy.demo", DisplayName = "Owner" },
            new User { Id = 2, Email = "editor@docsy.demo", DisplayName = "Editor" });
        await db.SaveChangesAsync();

        var service = new DocumentService(db);
        var initial = JsonDocument.Parse("""{"type":"doc","content":[{"type":"paragraph"}]}""").RootElement.Clone();
        var created = await service.CreateAsync(1, new CreateDocumentRequest("Original", initial));
        await service.ShareAsync(1, created.Id, new ShareDocumentRequest("editor@docsy.demo", "edit"));

        var changed = JsonDocument.Parse("""{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"edited"}]}]}""").RootElement.Clone();
        var updated = await service.UpdateAsync(2, created.Id,
            new UpdateDocumentRequest(null, changed, created.Version), new DefaultHttpContext());
        Assert.Equal("edit", updated.Permission);
        Assert.Equal(created.Version + 1, updated.Version);

        var forbidden = await Assert.ThrowsAsync<ApiException>(() =>
            service.UpdateAsync(2, created.Id,
                new UpdateDocumentRequest("Not owner", changed, updated.Version), new DefaultHttpContext()));
        Assert.Equal(StatusCodes.Status403Forbidden, forbidden.StatusCode);
    }
}

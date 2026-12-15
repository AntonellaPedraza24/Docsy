using System.Text.Json;

namespace Docsy.Api.DTOs;

public sealed record DemoUserDto(int Id, string DisplayName, string Email);

public sealed record DocumentDto(
    int Id,
    string Title,
    JsonElement? Content,
    DemoUserDto Owner,
    string Permission,
    DateTime UpdatedAt,
    int Version);

public sealed record CreateDocumentRequest(string? Title, JsonElement? Content);

public sealed record UpdateDocumentRequest(
    string? Title,
    JsonElement? Content,
    int ExpectedVersion);

public sealed record ShareDocumentRequest(string? Email, string? Permission);

public sealed record DocumentShareDto(
    DemoUserDto User,
    string Permission,
    DateTime CreatedAt);

public sealed record ImportDocumentDto(
    string FileName,
    string SuggestedTitle,
    string SourceText);

namespace Docsy.Api.Entities;

public sealed class User
{
    public int Id { get; set; }
    public required string Email { get; set; }
    public required string DisplayName { get; set; }
    public List<Document> OwnedDocuments { get; set; } = [];
    public List<DocumentShare> Shares { get; set; } = [];
}

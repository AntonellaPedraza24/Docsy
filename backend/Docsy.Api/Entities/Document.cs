namespace Docsy.Api.Entities;

public sealed class Document
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string ContentJson { get; set; }
    public int OwnerId { get; set; }
    public User Owner { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int Version { get; set; } = 1;
    public List<DocumentShare> Shares { get; set; } = [];
}

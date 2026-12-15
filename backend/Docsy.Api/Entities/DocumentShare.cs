namespace Docsy.Api.Entities;

public sealed class DocumentShare
{
    public int Id { get; set; }
    public int DocumentId { get; set; }
    public Document Document { get; set; } = null!;
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public required string Permission { get; set; }
    public DateTime CreatedAt { get; set; }
}

using Docsy.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace Docsy.Api.Data;

public sealed class DocsyDbContext(DbContextOptions<DocsyDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Document> Documents => Set<Document>();
    public DbSet<DocumentShare> DocumentShares => Set<DocumentShare>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>()
            .HasIndex(user => user.Email)
            .IsUnique();

        modelBuilder.Entity<Document>()
            .HasOne(document => document.Owner)
            .WithMany(user => user.OwnedDocuments)
            .HasForeignKey(document => document.OwnerId)
            .OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<Document>()
            .HasIndex(document => new { document.OwnerId, document.UpdatedAt });

        modelBuilder.Entity<DocumentShare>()
            .HasIndex(share => new { share.DocumentId, share.UserId })
            .IsUnique();
        modelBuilder.Entity<DocumentShare>()
            .HasIndex(share => share.UserId);
        modelBuilder.Entity<DocumentShare>()
            .HasOne(share => share.Document)
            .WithMany(document => document.Shares)
            .HasForeignKey(share => share.DocumentId)
            .OnDelete(DeleteBehavior.Cascade);
        modelBuilder.Entity<DocumentShare>()
            .HasOne(share => share.User)
            .WithMany(user => user.Shares)
            .HasForeignKey(share => share.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

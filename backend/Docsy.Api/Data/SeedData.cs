using Docsy.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace Docsy.Api.Data;

public static class SeedData
{
    public static async Task InitializeAsync(DocsyDbContext db)
    {
        var users = new[]
        {
            new User { Id = 1, Email = "ana@docsy.demo", DisplayName = "Ana Pérez" },
            new User { Id = 2, Email = "bruno@docsy.demo", DisplayName = "Bruno Díaz" },
            new User { Id = 3, Email = "carla@docsy.demo", DisplayName = "Carla Gómez" }
        };

        foreach (var user in users)
        {
            if (!await db.Users.AnyAsync(existing => existing.Id == user.Id))
                db.Users.Add(user);
        }

        await db.SaveChangesAsync();
    }
}

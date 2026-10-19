using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class AnglesSeeder
{
    private readonly AppDbContext _db;

    public AnglesSeeder(AppDbContext db) => _db = db;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var items = new[]
        {
            ("Лево", "Left", 0),
            ("Десно", "Right", 1)
        };

        var existing = await _db.Angles.Select(a => a.NameMk).ToListAsync(cancellationToken);
        foreach (var (nameMk, nameEn, sort) in items)
        {
            if (existing.Contains(nameMk))
            {
                continue;
            }

            _db.Angles.Add(new Angle { NameMk = nameMk, NameEn = nameEn, SortOrder = sort, IsActive = true });
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}

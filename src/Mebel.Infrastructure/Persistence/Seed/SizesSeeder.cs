using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class SizesSeeder
{
    private static readonly (string NameMk, string NameEn, int Sort)[] Sizes =
    [
        ("80x80 cm", "80x80 cm", 0),
        ("120x60 cm", "120x60 cm", 1),
        ("140x70 cm", "140x70 cm", 2),
        ("160x80 cm", "160x80 cm", 3),
        ("180x90 cm", "180x90 cm", 4),
        ("200x90 cm", "200x90 cm", 5),
        ("200x100 cm", "200x100 cm", 6),
        ("220x100 cm", "220x100 cm", 7)
    ];

    private readonly AppDbContext _db;

    public SizesSeeder(AppDbContext db) => _db = db;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var existing = await _db.Sizes.Select(s => s.NameMk).ToListAsync(cancellationToken);
        foreach (var (nameMk, nameEn, sort) in Sizes)
        {
            if (existing.Contains(nameMk))
            {
                continue;
            }

            _db.Sizes.Add(new Size { NameMk = nameMk, NameEn = nameEn, SortOrder = sort, IsActive = true });
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}

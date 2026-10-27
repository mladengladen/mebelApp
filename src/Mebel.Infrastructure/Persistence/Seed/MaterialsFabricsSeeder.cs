using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class MaterialsFabricsSeeder
{
    private static readonly (string NameMk, string NameEn, int Sort)[] Materials =
    [
        ("Даб", "Oak", 0),
        ("Метал", "Metal", 1),
        ("Орев", "Walnut", 2),
    ];

    private static readonly (string NameMk, string NameEn, int Sort)[] FabricMaterials =
    [
        ("Памук", "Cotton", 0),
        ("Полиестер", "Polyester", 1),
        ("Волна", "Wool", 2),
    ];

    private static readonly (string NameMk, string NameEn, string? Hex, int Sort)[] Fabrics =
    [
        ("Кадифе", "Velvet", "#4A3728", 0),
        ("Лен", "Linen", "#C4B7A6", 1),
        ("Букле", "Bouclé", "#E8E0D5", 2),
    ];

    private readonly AppDbContext _db;

    public MaterialsFabricsSeeder(AppDbContext db) => _db = db;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var existingMaterials = await _db.Materials.Select(m => m.NameMk).ToListAsync(cancellationToken);
        foreach (var (nameMk, nameEn, sort) in Materials)
        {
            if (existingMaterials.Contains(nameMk))
            {
                continue;
            }

            _db.Materials.Add(new Material
            {
                NameMk = nameMk,
                NameEn = nameEn,
                SortOrder = sort,
                IsActive = true,
            });
        }

        var existingFabricMaterials = await _db.FabricMaterials.Select(m => m.NameMk).ToListAsync(cancellationToken);
        foreach (var (nameMk, nameEn, sort) in FabricMaterials)
        {
            if (existingFabricMaterials.Contains(nameMk))
            {
                continue;
            }

            _db.FabricMaterials.Add(new FabricMaterial
            {
                NameMk = nameMk,
                NameEn = nameEn,
                SortOrder = sort,
                IsActive = true,
            });
        }

        var existingFabrics = await _db.Fabrics.Select(f => f.NameMk).ToListAsync(cancellationToken);
        foreach (var (nameMk, nameEn, hex, sort) in Fabrics)
        {
            if (existingFabrics.Contains(nameMk))
            {
                continue;
            }

            _db.Fabrics.Add(new Fabric
            {
                NameMk = nameMk,
                NameEn = nameEn,
                HexCode = hex,
                SortOrder = sort,
                IsActive = true,
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}

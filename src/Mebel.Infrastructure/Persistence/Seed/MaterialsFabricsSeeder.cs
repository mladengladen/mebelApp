using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class MaterialsFabricsSeeder
{
    private static readonly (string NameMk, string NameEn, int Sort)[] Materials =
    [
        ("Даб", "Oak", 0),
        ("Орев", "Walnut", 1),
        ("Бука", "Beech", 2),
        ("Јасен", "Ash", 3),
        ("Бор", "Pine", 4),
        ("Бреза", "Birch", 5),
        ("Метал", "Metal", 6),
        ("МДФ", "MDF", 7),
        ("Шперплоча", "Plywood", 8),
        ("Стакло", "Glass", 9),
        ("Мермер", "Marble", 10),
        ("Ратан", "Rattan", 11),
        ("Пластика", "Plastic", 12),
        ("Камен", "Stone", 13),
    ];

    private static readonly (string NameMk, string NameEn, int Sort)[] FabricMaterials =
    [
        ("Памук", "Cotton", 0),
        ("Полиестер", "Polyester", 1),
        ("Волна", "Wool", 2),
        ("Лен", "Linen", 3),
        ("Микрофибер", "Microfiber", 4),
        ("Кожа", "Leather", 5),
        ("Еко-кожа", "Faux leather", 6),
        ("Шенил", "Chenille", 7),
    ];

    private static readonly (string NameMk, string NameEn, string? Hex, int Sort)[] Fabrics =
    [
        ("Кадифе", "Velvet", "#4A3728", 0),
        ("Лен ткаенина", "Linen weave", "#C4B7A6", 1),
        ("Букле", "Bouclé", "#E8E0D5", 2),
        ("Кордурој", "Corduroy", "#6B4F3A", 3),
        ("Жакард", "Jacquard", "#8B7355", 4),
        ("Антилопа", "Suede", "#A67B5B", 5),
        ("Платно", "Canvas", "#D6C6A8", 6),
        ("Твил", "Twill", "#9A8B78", 7),
        ("Шенил ткаенина", "Chenille fabric", "#7A6A58", 8),
        ("Еко-кожа ткаенина", "Leatherette", "#2C2C2C", 9),
        ("Ребраста", "Ribbed", "#B8A99A", 10),
        ("Сатен", "Satin", "#D4C4B0", 11),
    ];

    private readonly AppDbContext _db;

    public MaterialsFabricsSeeder(AppDbContext db) => _db = db;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var existingMaterials = await _db.Materials.Select(m => m.NameMk).ToListAsync(cancellationToken);
        foreach (var (nameMk, nameEn, sort) in Materials)
        {
            if (existingMaterials.Contains(nameMk)) continue;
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
            if (existingFabricMaterials.Contains(nameMk)) continue;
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
            if (existingFabrics.Contains(nameMk)) continue;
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

using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class ColorsSeeder
{
    private static readonly (string NameMk, string NameEn, string Hex, int Sort)[] Colors =
    [
            ("Бела", "White", "#FFFFFF", 0),
            ("Црна", "Black", "#1A1A1A", 1),
            ("Сива", "Gray", "#808080", 2),
            ("Светло сива", "Light Gray", "#D3D3D3", 3),
            ("Темно сива", "Dark Gray", "#4A4A4A", 4),
            ("Беж", "Beige", "#F5F5DC", 5),
            ("Крем", "Cream", "#FFFDD0", 6),
            ("Кафеава", "Brown", "#8B4513", 7),
            ("Светло кафеава", "Light Brown", "#C4A484", 8),
            ("Темно кафеава", "Dark Brown", "#3D2314", 9),
            ("Даб", "Oak", "#C19A6B", 10),
            ("Орев", "Walnut", "#5C4033", 11),
            ("Бреза", "Birch", "#E8D4A2", 12),
            ("Сино", "Blue", "#4A6FA5", 13),
            ("Темно сино", "Navy", "#1B2A4A", 14),
            ("Зелена", "Green", "#4F7942", 15),
            ("Маслинеста", "Olive", "#708238", 16),
            ("Црвена", "Red", "#A52A2A", 17),
            ("Бордо", "Burgundy", "#800020", 18),
            ("Розова", "Pink", "#E8B4B8", 19),
            ("Жолта", "Yellow", "#E8C547", 20),
            ("Портокалова", "Orange", "#D2691E", 21),
            ("Виолетова", "Purple", "#6B5B95", 22),
            ("Тиркизна", "Teal", "#367588", 23),
            ("Златна", "Gold", "#C5A572", 24),
            ("Сребрена", "Silver", "#C0C0C0", 25),
            ("Антрацит", "Anthracite", "#2F353B", 26),
            ("Слонова коска", "Ivory", "#FFFFF0", 27),
            ("Терракота", "Terracotta", "#E2725B", 28),
            ("Ментол", "Mint", "#98D7C2", 29)
    ];

    private readonly AppDbContext _db;

    public ColorsSeeder(AppDbContext db) => _db = db;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var existing = await _db.Colors.Select(c => c.NameMk).ToListAsync(cancellationToken);
        foreach (var (nameMk, nameEn, hex, sort) in Colors)
        {
            if (existing.Contains(nameMk))
            {
                continue;
            }

            _db.Colors.Add(new Color
            {
                NameMk = nameMk,
                NameEn = nameEn,
                HexCode = hex,
                SortOrder = sort,
                IsActive = true
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}

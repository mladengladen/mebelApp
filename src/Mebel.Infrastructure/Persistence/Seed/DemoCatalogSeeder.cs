using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class DemoCatalogSeeder
{
    private readonly AppDbContext _db;

    public DemoCatalogSeeder(AppDbContext db) => _db = db;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        if (await _db.Categories.AnyAsync(cancellationToken))
        {
            return;
        }

        var sofas = new Category
        {
            Name = "Каучи",
            NameEn = "Sofas",
            Slug = "sofas",
            SortOrder = 0,
            IsActive = true
        };
        var tables = new Category
        {
            Name = "Маси",
            NameEn = "Tables",
            Slug = "tables",
            SortOrder = 1,
            IsActive = true
        };
        var chairs = new Category
        {
            Name = "Столчиња",
            NameEn = "Chairs",
            Slug = "chairs",
            SortOrder = 2,
            IsActive = true
        };
        _db.Categories.AddRange(sofas, tables, chairs);
        await _db.SaveChangesAsync(cancellationToken);

        var gray = await _db.Colors.FirstAsync(c => c.NameMk == "Сива", cancellationToken);
        var beige = await _db.Colors.FirstAsync(c => c.NameMk == "Беж", cancellationToken);
        var size200 = await _db.Sizes.FirstAsync(s => s.NameMk == "200x90 cm", cancellationToken);
        var size180 = await _db.Sizes.FirstAsync(s => s.NameMk == "180x90 cm", cancellationToken);
        var left = await _db.Angles.FirstAsync(a => a.NameMk == "Лево", cancellationToken);
        var right = await _db.Angles.FirstAsync(a => a.NameMk == "Десно", cancellationToken);

        var cornerSofa = new Article
        {
            CategoryId = sofas.Id,
            Name = "Аголен кауч Скопје",
            NameEn = "Skopje Corner Sofa",
            Slug = "skopje-corner-sofa",
            Description = "Удобен аголен кауч за дневна соба.",
            DescriptionEn = "Comfortable corner sofa for the living room.",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            Variants =
            {
                new ArticleVariant
                {
                    Sku = "SOFA-SKP-200-GRAY-L",
                    SizeId = size200.Id,
                    ColorId = gray.Id,
                    AngleId = left.Id,
                    Price = 45990m,
                    Stock = 8,
                    IsActive = true
                },
                new ArticleVariant
                {
                    Sku = "SOFA-SKP-200-GRAY-R",
                    SizeId = size200.Id,
                    ColorId = gray.Id,
                    AngleId = right.Id,
                    Price = 45990m,
                    Stock = 5,
                    IsActive = true
                },
                new ArticleVariant
                {
                    Sku = "SOFA-SKP-180-BEIGE-L",
                    SizeId = size180.Id,
                    ColorId = beige.Id,
                    AngleId = left.Id,
                    Price = 42990m,
                    Stock = 3,
                    IsActive = true
                }
            }
        };

        var diningTable = new Article
        {
            CategoryId = tables.Id,
            Name = "Трпезариска маса Охрид",
            NameEn = "Ohrid Dining Table",
            Slug = "ohrid-dining-table",
            Description = "Маса од дабово дрво.",
            DescriptionEn = "Oak wood dining table.",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            Variants =
            {
                new ArticleVariant
                {
                    Sku = "TBL-OHR-200",
                    SizeId = size200.Id,
                    Price = 18990m,
                    Stock = 12,
                    IsActive = true
                }
            }
        };

        var chair = new Article
        {
            CategoryId = chairs.Id,
            Name = "Столче Битола",
            NameEn = "Bitola Chair",
            Slug = "bitola-chair",
            Description = "Тапацирано столче.",
            DescriptionEn = "Upholstered chair.",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            Variants =
            {
                new ArticleVariant
                {
                    Sku = "CHR-BTL-GRAY",
                    ColorId = gray.Id,
                    Price = 4990m,
                    Stock = 40,
                    IsActive = true
                },
                new ArticleVariant
                {
                    Sku = "CHR-BTL-BEIGE",
                    ColorId = beige.Id,
                    Price = 4990m,
                    Stock = 2,
                    IsActive = true
                }
            }
        };

        _db.Articles.AddRange(cornerSofa, diningTable, chair);
        await _db.SaveChangesAsync(cancellationToken);
    }
}

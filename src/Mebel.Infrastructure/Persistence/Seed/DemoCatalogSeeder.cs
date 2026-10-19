using ImageMagick;
using Mebel.Application.Common.Interfaces;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class DemoCatalogSeeder
{
    private readonly AppDbContext _db;
    private readonly IFileStorage _storage;

    public DemoCatalogSeeder(AppDbContext db, IFileStorage storage)
    {
        _db = db;
        _storage = storage;
    }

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

        var sofaImg = await WritePlaceholderAsync("articles/skopje-corner-sofa", MagickColors.Sienna, cancellationToken);
        var tableImg = await WritePlaceholderAsync("articles/ohrid-dining-table", MagickColors.Peru, cancellationToken);
        var chairImg = await WritePlaceholderAsync("articles/bitola-chair", MagickColors.DimGray, cancellationToken);

        var cornerSofa = new Article
        {
            CategoryId = sofas.Id,
            Name = "Аголен кауч Скопје",
            NameEn = "Skopje Corner Sofa",
            Slug = "skopje-corner-sofa",
            Description = "Удобен аголен кауч за дневна соба.",
            DescriptionEn = "Comfortable corner sofa for the living room.",
            ImgPath = sofaImg,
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
            ImgPath = tableImg,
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
            ImgPath = chairImg,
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

        var promo = new Promotion
        {
            Name = "Пролетна понуда",
            NameEn = "Spring offer",
            ShowAsBanner = true,
            ImgPath = await WriteBannerAsync("banners/spring-offer", cancellationToken),
            DiscountType = DiscountType.Percent,
            Value = 10m,
            Status = PromotionStatus.Active,
            IsLimited = false,
            CreatedAt = DateTime.UtcNow,
            PromotionArticles =
            {
                new PromotionArticle { ArticleId = cornerSofa.Id }
            }
        };
        _db.Promotions.Add(promo);
        await _db.SaveChangesAsync(cancellationToken);
    }

    private async Task<string> WritePlaceholderAsync(string basePath, MagickColor color, CancellationToken cancellationToken)
    {
        await SaveSizedAsync($"{basePath}-thumb.webp", 200, 150, color, cancellationToken);
        await SaveSizedAsync($"{basePath}-card.webp", 600, 450, color, cancellationToken);
        await SaveSizedAsync($"{basePath}-full.webp", 1200, 900, color, cancellationToken);
        return basePath;
    }

    private async Task<string> WriteBannerAsync(string path, CancellationToken cancellationToken)
    {
        var relative = $"{path}.webp";
        await SaveSizedAsync(relative, 1600, 900, MagickColors.DarkSlateGray, cancellationToken);
        return relative;
    }

    private async Task SaveSizedAsync(string relativePath, int width, int height, MagickColor color, CancellationToken cancellationToken)
    {
        using var image = new MagickImage(color, (uint)width, (uint)height);
        image.Format = MagickFormat.WebP;
        image.Quality = 80;
        await using var ms = new MemoryStream();
        await image.WriteAsync(ms, cancellationToken);
        ms.Position = 0;
        await _storage.SaveAsync(ms, relativePath, cancellationToken);
    }
}

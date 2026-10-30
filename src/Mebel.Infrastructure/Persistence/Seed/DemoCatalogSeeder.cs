using ImageMagick;
using Mebel.Application.Common.Interfaces;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class DemoCatalogSeeder
{
    // Fixed output sizes (keep in sync with ImageOptions defaults).
    private const int ThumbW = 300, ThumbH = 200;
    private const int CardW = 600, CardH = 400;
    private const int FullW = 1800, FullH = 1200;
    private const int BannerW = 1800, BannerH = 600;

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

        // Corner sofas are a subcategory (there is no "angle" concept any more).
        var cornerSofas = new Category
        {
            ParentId = sofas.Id,
            Name = "Аголни каучи",
            NameEn = "Corner sofas",
            Slug = "corner-sofas",
            SortOrder = 0,
            IsActive = true
        };
        _db.Categories.Add(cornerSofas);
        await _db.SaveChangesAsync(cancellationToken);

        var gray = await _db.Colors.FirstAsync(c => c.NameMk == "Сива", cancellationToken);
        var beige = await _db.Colors.FirstAsync(c => c.NameMk == "Беж", cancellationToken);
        var oak = await _db.Materials.FirstAsync(m => m.NameMk == "Даб", cancellationToken);
        var walnut = await _db.Materials.FirstAsync(m => m.NameMk == "Орев", cancellationToken);
        var metal = await _db.Materials.FirstAsync(m => m.NameMk == "Метал", cancellationToken);
        var polyester = await _db.FabricMaterials.FirstAsync(m => m.NameMk == "Полиестер", cancellationToken);
        var cotton = await _db.FabricMaterials.FirstAsync(m => m.NameMk == "Памук", cancellationToken);
        var velvet = await _db.Fabrics.FirstAsync(f => f.NameMk == "Кадифе", cancellationToken);
        var linen = await _db.Fabrics.FirstAsync(f => f.NameMk == "Лен", cancellationToken);
        var now = DateTime.UtcNow;

        // Sample galleries: 3:2 placeholders written at the fixed thumb/card/full sizes.
        var sofaImg1 = await WriteGalleryImageAsync("articles/gallery/skopje-corner-sofa-1", MagickColors.Sienna, cancellationToken);
        var sofaImg2 = await WriteGalleryImageAsync("articles/gallery/skopje-corner-sofa-2", MagickColors.Tan, cancellationToken);
        var tableImg1 = await WriteGalleryImageAsync("articles/gallery/ohrid-dining-table-1", MagickColors.Peru, cancellationToken);
        var chairImg1 = await WriteGalleryImageAsync("articles/gallery/bitola-chair-1", MagickColors.DimGray, cancellationToken);
        var chairImg2 = await WriteGalleryImageAsync("articles/gallery/bitola-chair-2", MagickColors.Wheat, cancellationToken);

        var sofaGray = new ArticleImage { ImgPath = sofaImg1, FillColor = "#8B5A2B", SortOrder = 0, CreatedAt = now };
        var sofaBeige = new ArticleImage { ImgPath = sofaImg2, FillColor = "#D2B48C", SortOrder = 1, CreatedAt = now };
        var tableOak = new ArticleImage { ImgPath = tableImg1, FillColor = "#CD853F", SortOrder = 0, CreatedAt = now };
        var chairGray = new ArticleImage { ImgPath = chairImg1, FillColor = "#696969", SortOrder = 0, CreatedAt = now };
        var chairBeige = new ArticleImage { ImgPath = chairImg2, FillColor = "#F5DEB3", SortOrder = 1, CreatedAt = now };

        var cornerSofa = new Article
        {
            CategoryId = cornerSofas.Id,
            Name = "Аголен кауч Скопје",
            NameEn = "Skopje Corner Sofa",
            Slug = "skopje-corner-sofa",
            Description = "Удобен аголен кауч за дневна соба.",
            DescriptionEn = "Comfortable corner sofa for the living room.",
            Width = 280m,
            Height = 85m,
            Depth = 160m,
            Price = 45990m,
            ImgPath = sofaGray.ImgPath,
            IsActive = true,
            CreatedAt = now,
            Images = { sofaGray, sofaBeige },
            Materials = { new ArticleMaterial { MaterialId = oak.Id } },
            FabricMaterials =
            {
                new ArticleFabricMaterial { FabricMaterialId = polyester.Id },
                new ArticleFabricMaterial { FabricMaterialId = cotton.Id },
            },
            Fabrics =
            {
                new ArticleFabric { FabricId = velvet.Id },
                new ArticleFabric { FabricId = linen.Id },
            },
            Colors =
            {
                new ArticleColor { ColorId = gray.Id },
                new ArticleColor { ColorId = beige.Id },
            },
            Attributes =
            {
                new ArticleAttribute { Key = "Материјал", Value = "Ткаенина / дрвена конструкција" },
                new ArticleAttribute { Key = "Гаранција", Value = "2 години" }
            },
            Variants =
            {
                new ArticleVariant
                {
                    Name = "Gray velvet",
                    Sku = "SKOPJECO-001",
                    FabricMaterialId = polyester.Id,
                    FabricId = velvet.Id,
                    ColorId = gray.Id,
                    IsActive = true,
                    IsDefault = true,
                    Image = sofaGray
                },
                new ArticleVariant
                {
                    Name = "Gray linen compact",
                    Sku = "SKOPJECO-002",
                    FabricMaterialId = cotton.Id,
                    FabricId = linen.Id,
                    ColorId = gray.Id,
                    CustomWidth = 240m,
                    CustomDepth = 150m,
                    CustomPrice = 42990m,
                    IsActive = true,
                    Image = sofaGray
                },
                new ArticleVariant
                {
                    Name = "Beige velvet",
                    Sku = "SKOPJECO-003",
                    FabricMaterialId = polyester.Id,
                    FabricId = velvet.Id,
                    ColorId = beige.Id,
                    CustomPrice = 47990m,
                    IsActive = true,
                    Image = sofaBeige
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
            Width = 200m,
            Height = 75m,
            Depth = 90m,
            Price = 18990m,
            ImgPath = tableOak.ImgPath,
            IsActive = true,
            CreatedAt = now,
            Images = { tableOak },
            Materials =
            {
                new ArticleMaterial { MaterialId = oak.Id },
                new ArticleMaterial { MaterialId = walnut.Id },
            },
            Attributes =
            {
                new ArticleAttribute { Key = "Материјал", Value = "Масивно дрво" }
            },
            Variants =
            {
                // Structure materials (oak/walnut) are article-level only; no fabric combo axes.
                new ArticleVariant
                {
                    Name = "Standard",
                    Sku = "OHRIDDIN-001",
                    IsActive = true,
                    IsDefault = true,
                    Image = tableOak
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
            Width = 45m,
            Height = 90m,
            Depth = 50m,
            Price = 4990m,
            ImgPath = chairGray.ImgPath,
            IsActive = true,
            CreatedAt = now,
            Images = { chairGray, chairBeige },
            Materials = { new ArticleMaterial { MaterialId = metal.Id } },
            FabricMaterials = { new ArticleFabricMaterial { FabricMaterialId = cotton.Id } },
            Fabrics = { new ArticleFabric { FabricId = linen.Id } },
            Colors =
            {
                new ArticleColor { ColorId = gray.Id },
                new ArticleColor { ColorId = beige.Id },
            },
            Variants =
            {
                new ArticleVariant
                {
                    Name = "Gray",
                    Sku = "BITOLACH-001",
                    FabricMaterialId = cotton.Id,
                    FabricId = linen.Id,
                    ColorId = gray.Id,
                    IsActive = true,
                    IsDefault = true,
                    Image = chairGray
                },
                new ArticleVariant
                {
                    Name = "Beige",
                    Sku = "BITOLACH-002",
                    FabricMaterialId = cotton.Id,
                    FabricId = linen.Id,
                    ColorId = beige.Id,
                    IsActive = true,
                    Image = chairBeige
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
                new PromotionArticle
                {
                    ArticleId = cornerSofa.Id,
                    DiscountType = DiscountType.Percent,
                    Value = 10m,
                }
            }
        };
        _db.Promotions.Add(promo);
        await _db.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Writes {basePath}-thumb/-card/-full.webp at 300x200 / 600x400 / 1800x1200 (3:2).</summary>
    private async Task<string> WriteGalleryImageAsync(string basePath, MagickColor color, CancellationToken cancellationToken)
    {
        await SaveSizedAsync($"{basePath}-thumb.webp", ThumbW, ThumbH, color, cancellationToken);
        await SaveSizedAsync($"{basePath}-card.webp", CardW, CardH, color, cancellationToken);
        await SaveSizedAsync($"{basePath}-full.webp", FullW, FullH, color, cancellationToken);
        return basePath;
    }

    /// <summary>Banner at 1800x600 (3:1).</summary>
    private async Task<string> WriteBannerAsync(string path, CancellationToken cancellationToken)
    {
        var relative = $"{path}.webp";
        await SaveSizedAsync(relative, BannerW, BannerH, MagickColors.DarkSlateGray, cancellationToken);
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

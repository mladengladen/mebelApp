using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Localization;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Dtos;
using Mebel.Application.Features.Pricing;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class CatalogService : ICatalogService
{
    private readonly AppDbContext _db;
    private readonly IPricingService _pricing;
    private readonly IMemoryCache _cache;
    private readonly CacheOptions _cacheOptions;
    private readonly PagingOptions _paging;
    private readonly TimeProvider _clock;

    public CatalogService(
        AppDbContext db,
        IPricingService pricing,
        IMemoryCache cache,
        IOptions<CacheOptions> cacheOptions,
        IOptions<PagingOptions> paging,
        TimeProvider clock)
    {
        _db = db;
        _pricing = pricing;
        _cache = cache;
        _cacheOptions = cacheOptions.Value;
        _paging = paging.Value;
        _clock = clock;
    }

    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(string language, CancellationToken cancellationToken = default)
    {
        var cacheKey = $"categories:{NormalizeLang(language)}";
        return (await _cache.GetOrCreateAsync(cacheKey, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(_cacheOptions.CategoriesMinutes);
            var all = await _db.Categories.AsNoTracking()
                .Where(c => c.IsActive)
                .OrderBy(c => c.SortOrder)
                .ThenBy(c => c.Id)
                .Select(c => new { c.Id, c.Name, c.NameEn, c.Slug, c.ParentId, c.SortOrder })
                .ToListAsync(cancellationToken);

            var roots = all.Where(c => c.ParentId is null).ToList();
            return (IReadOnlyList<CategoryDto>)roots.Select(r => new CategoryDto(
                r.Id,
                LocalizedName.Resolve(language, r.Name, r.NameEn),
                r.Slug,
                r.ParentId,
                r.SortOrder,
                all.Where(c => c.ParentId == r.Id)
                    .Select(c => new CategoryDto(
                        c.Id,
                        LocalizedName.Resolve(language, c.Name, c.NameEn),
                        c.Slug,
                        c.ParentId,
                        c.SortOrder,
                        Array.Empty<CategoryDto>()))
                    .ToList())).ToList();
        }))!;
    }

    public async Task<FilterOptionsDto> GetFilterOptionsAsync(
        string? categorySlug,
        string language,
        CancellationToken cancellationToken = default)
    {
        var variants = _db.ArticleVariants.AsNoTracking()
            .Where(v => !v.IsDeleted && v.IsActive && !v.Article.IsDeleted && v.Article.IsActive);

        if (!string.IsNullOrWhiteSpace(categorySlug))
        {
            var categoryIds = await ResolveCategoryIdsAsync(categorySlug, cancellationToken);
            if (categoryIds is null)
            {
                return new FilterOptionsDto([], [], [], [], null, null, null, null, null, null, null, null, false);
            }

            variants = variants.Where(v => categoryIds.Contains(v.Article.CategoryId));
        }

        var rows = await variants
            .Select(v => new
            {
                v.ArticleId,
                v.FabricMaterialId,
                v.FabricId,
                v.ColorId,
                Width = v.CustomWidth ?? v.Article.Width,
                Height = v.CustomHeight ?? v.Article.Height,
                Depth = v.CustomDepth ?? v.Article.Depth,
            })
            .ToListAsync(cancellationToken);

        var colorIds = rows.Where(r => r.ColorId != null).Select(r => r.ColorId!.Value).Distinct().ToList();
        var colors = await _db.Colors.AsNoTracking()
            .Where(c => c.IsActive && colorIds.Contains(c.Id))
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .Select(c => new FilterOptionDto(c.Id, LocalizedName.Resolve(language, c.NameMk, c.NameEn), c.HexCode))
            .ToListAsync(cancellationToken);

        // Structure materials come from article selections, not the variant combo.
        var articleIdsForMaterials = rows.Select(r => r.ArticleId).Distinct().ToList();
        var materialIds = await _db.ArticleMaterials.AsNoTracking()
            .Where(am => articleIdsForMaterials.Contains(am.ArticleId))
            .Select(am => am.MaterialId)
            .Distinct()
            .ToListAsync(cancellationToken);
        var materials = await _db.Materials.AsNoTracking()
            .Where(m => m.IsActive && materialIds.Contains(m.Id))
            .OrderBy(m => m.SortOrder).ThenBy(m => m.Id)
            .Select(m => new FilterOptionDto(m.Id, LocalizedName.Resolve(language, m.NameMk, m.NameEn), null))
            .ToListAsync(cancellationToken);

        var fabricMaterialIds = rows.Where(r => r.FabricMaterialId != null).Select(r => r.FabricMaterialId!.Value).Distinct().ToList();
        var fabricMaterials = await _db.FabricMaterials.AsNoTracking()
            .Where(m => m.IsActive && fabricMaterialIds.Contains(m.Id))
            .OrderBy(m => m.SortOrder).ThenBy(m => m.Id)
            .Select(m => new FilterOptionDto(m.Id, LocalizedName.Resolve(language, m.NameMk, m.NameEn), null))
            .ToListAsync(cancellationToken);

        var fabricIds = rows.Where(r => r.FabricId != null).Select(r => r.FabricId!.Value).Distinct().ToList();
        var fabrics = await _db.Fabrics.AsNoTracking()
            .Where(f => f.IsActive && fabricIds.Contains(f.Id))
            .OrderBy(f => f.SortOrder).ThenBy(f => f.Id)
            .Select(f => new FilterOptionDto(f.Id, LocalizedName.Resolve(language, f.NameMk, f.NameEn), f.HexCode))
            .ToListAsync(cancellationToken);

        // Prices are the same final card prices the article list filters on.
        var prices = await _pricing.GetArticlePricesAsync(articleIdsForMaterials, cancellationToken);
        var finalPrices = prices.Values.Select(p => p.Price.FinalPrice).ToList();

        return new FilterOptionsDto(
            colors,
            materials,
            fabricMaterials,
            fabrics,
            finalPrices.Count == 0 ? null : finalPrices.Min(),
            finalPrices.Count == 0 ? null : finalPrices.Max(),
            MinOrNull(rows.Select(r => r.Width)),
            MaxOrNull(rows.Select(r => r.Width)),
            MinOrNull(rows.Select(r => r.Height)),
            MaxOrNull(rows.Select(r => r.Height)),
            MinOrNull(rows.Select(r => r.Depth)),
            MaxOrNull(rows.Select(r => r.Depth)),
            rows.Count > 0);
    }

    private static decimal? MinOrNull(IEnumerable<decimal?> values)
    {
        var list = values.Where(v => v is not null).Select(v => v!.Value).ToList();
        return list.Count == 0 ? null : list.Min();
    }

    private static decimal? MaxOrNull(IEnumerable<decimal?> values)
    {
        var list = values.Where(v => v is not null).Select(v => v!.Value).ToList();
        return list.Count == 0 ? null : list.Max();
    }

    /// <summary>Active category (and its active subcategories) for the slug; null when the slug is unknown.</summary>
    private async Task<List<int>?> ResolveCategoryIdsAsync(string categorySlug, CancellationToken cancellationToken)
    {
        var slug = categorySlug.Trim();
        var matchedId = await _db.Categories.AsNoTracking()
            .Where(c => c.IsActive && c.Slug == slug)
            .Select(c => (int?)c.Id)
            .FirstOrDefaultAsync(cancellationToken);
        if (matchedId is null)
        {
            return null;
        }

        return await _db.Categories.AsNoTracking()
            .Where(c => c.IsActive && (c.Id == matchedId.Value || c.ParentId == matchedId.Value))
            .Select(c => c.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task<PagedArticlesDto> GetArticlesAsync(ArticleListQuery query, CancellationToken cancellationToken = default)
    {
        var pageSize = Math.Clamp(query.PageSize <= 0 ? _paging.DefaultPageSize : query.PageSize, 1, _paging.MaxPageSize);
        var page = Math.Max(1, query.Page);
        var language = NormalizeLang(query.Language);

        var articlesQuery = _db.Articles.AsNoTracking()
            .Where(a => a.IsActive && !a.IsDeleted);

        if (!string.IsNullOrWhiteSpace(query.CategorySlug))
        {
            var categoryIds = await ResolveCategoryIdsAsync(query.CategorySlug, cancellationToken);
            if (categoryIds is null)
            {
                return new PagedArticlesDto([], page, pageSize, 0, 0);
            }

            articlesQuery = articlesQuery.Where(a => categoryIds.Contains(a.CategoryId));
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            articlesQuery = articlesQuery.Where(a =>
                a.Name.Contains(term)
                || (a.NameEn != null && a.NameEn.Contains(term))
                || (a.Description != null && a.Description.Contains(term))
                || (a.DescriptionEn != null && a.DescriptionEn.Contains(term))
                || a.Variants.Any(v =>
                    !v.IsDeleted
                    && v.IsActive
                    && ((v.Name != null && v.Name.Contains(term))
                        || (v.Color != null && (v.Color.NameMk.Contains(term) || (v.Color.NameEn != null && v.Color.NameEn.Contains(term))))
                        || (v.Fabric != null && (v.Fabric.NameMk.Contains(term) || (v.Fabric.NameEn != null && v.Fabric.NameEn.Contains(term))))
                        || (v.FabricMaterial != null && (v.FabricMaterial.NameMk.Contains(term) || (v.FabricMaterial.NameEn != null && v.FabricMaterial.NameEn.Contains(term)))))));
        }

        var colorIds = query.ColorIds is { Count: > 0 } ? query.ColorIds.ToList() : null;
        var hasColors = colorIds is not null;
        colorIds ??= [];
        var materialIds = query.MaterialIds is { Count: > 0 } ? query.MaterialIds.ToList() : null;
        var hasMaterials = materialIds is not null;
        materialIds ??= [];
        var fabricMaterialIds = query.FabricMaterialIds is { Count: > 0 } ? query.FabricMaterialIds.ToList() : null;
        var hasFabricMaterials = fabricMaterialIds is not null;
        fabricMaterialIds ??= [];
        var fabricIds = query.FabricIds is { Count: > 0 } ? query.FabricIds.ToList() : null;
        var hasFabrics = fabricIds is not null;
        fabricIds ??= [];
        var minWidth = query.MinWidth;
        var maxWidth = query.MaxWidth;
        var minHeight = query.MinHeight;
        var maxHeight = query.MaxHeight;
        var minDepth = query.MinDepth;
        var maxDepth = query.MaxDepth;

        // Structure materials are article-level; other filters must match the same variant.
        if (hasMaterials)
        {
            articlesQuery = articlesQuery.Where(a =>
                a.Materials.Any(m => materialIds.Contains(m.MaterialId)));
        }

        // Stock is no longer tracked: every active variant is orderable, so "in stock only" is always satisfied.
        if (hasColors || hasFabricMaterials || hasFabrics
            || minWidth is not null || maxWidth is not null
            || minHeight is not null || maxHeight is not null
            || minDepth is not null || maxDepth is not null)
        {
            // All variant-level filters must match the same variant; dimensions are effective values
            // (variant override ?? article default).
            articlesQuery = articlesQuery.Where(a => a.Variants.Any(v =>
                !v.IsDeleted
                && v.IsActive
                && (!hasColors || (v.ColorId != null && colorIds.Contains(v.ColorId.Value)))
                && (!hasFabricMaterials || (v.FabricMaterialId != null && fabricMaterialIds.Contains(v.FabricMaterialId.Value)))
                && (!hasFabrics || (v.FabricId != null && fabricIds.Contains(v.FabricId.Value)))
                && (minWidth == null || ((v.CustomWidth ?? a.Width) != null && (v.CustomWidth ?? a.Width) >= minWidth))
                && (maxWidth == null || ((v.CustomWidth ?? a.Width) != null && (v.CustomWidth ?? a.Width) <= maxWidth))
                && (minHeight == null || ((v.CustomHeight ?? a.Height) != null && (v.CustomHeight ?? a.Height) >= minHeight))
                && (maxHeight == null || ((v.CustomHeight ?? a.Height) != null && (v.CustomHeight ?? a.Height) <= maxHeight))
                && (minDepth == null || ((v.CustomDepth ?? a.Depth) != null && (v.CustomDepth ?? a.Depth) >= minDepth))
                && (maxDepth == null || ((v.CustomDepth ?? a.Depth) != null && (v.CustomDepth ?? a.Depth) <= maxDepth))));
        }

        var candidates = await articlesQuery
            .Select(a => new
            {
                a.Id,
                a.Name,
                a.NameEn,
                a.Slug,
                a.ImgPath,
                a.CreatedAt,
                CategorySlug = a.Category.Slug,
                Variants = a.Variants
                    .Where(v => !v.IsDeleted && v.IsActive)
                    .Select(v => new CardVariant(
                        v.Id,
                        v.FabricMaterialId,
                        v.FabricId,
                        v.ColorId,
                        v.IsDefault,
                        v.Image != null ? v.Image.ImgPath : null,
                        v.Image != null ? v.Image.FillColor : null,
                        v.Name,
                        v.Color != null ? v.Color.NameMk : null,
                        v.Color != null ? v.Color.NameEn : null,
                        v.Fabric != null ? v.Fabric.NameMk : null,
                        v.Fabric != null ? v.Fabric.NameEn : null,
                        v.FabricMaterial != null ? v.FabricMaterial.NameMk : null,
                        v.FabricMaterial != null ? v.FabricMaterial.NameEn : null))
                    .ToList(),
                FirstImage = a.Images
                    .OrderBy(i => i.SortOrder).ThenBy(i => i.Id)
                    .Select(i => new CardImage(i.ImgPath, i.FillColor))
                    .FirstOrDefault(),
            })
            .ToListAsync(cancellationToken);

        var articleIds = candidates.Select(c => c.Id).ToList();
        var prices = await _pricing.GetArticlePricesAsync(articleIds, cancellationToken);

        var cards = new List<ArticleCardDto>();
        foreach (var a in candidates)
        {
            if (!prices.TryGetValue(a.Id, out var priced))
            {
                continue;
            }

            if (query.MinPrice is not null && priced.Price.FinalPrice < query.MinPrice.Value)
            {
                continue;
            }

            if (query.MaxPrice is not null && priced.Price.FinalPrice > query.MaxPrice.Value)
            {
                continue;
            }

            var defaultVariant = a.Variants.FirstOrDefault(v => v.IsDefault) ?? a.Variants.OrderBy(v => v.Id).FirstOrDefault();
            var searchTerm = string.IsNullOrWhiteSpace(query.Search) ? null : query.Search.Trim();

            // Prefer a variant that matches filters or the search term so the card image reflects the hit.
            CardVariant? shown;
            if (hasColors || hasFabricMaterials || hasFabrics)
            {
                shown = a.Variants
                    .Where(v => (!hasColors || (v.ColorId is int cid && colorIds.Contains(cid)))
                                && (!hasFabricMaterials || (v.FabricMaterialId is int fmid && fabricMaterialIds.Contains(fmid)))
                                && (!hasFabrics || (v.FabricId is int fid && fabricIds.Contains(fid))))
                    .OrderByDescending(v => v.ImgPath != null)
                    .ThenByDescending(v => v.IsDefault)
                    .ThenBy(v => v.Id)
                    .FirstOrDefault() ?? defaultVariant;
            }
            else if (searchTerm is not null)
            {
                shown = a.Variants
                    .Where(v => VariantMatchesSearch(v, searchTerm))
                    .OrderByDescending(v => v.ImgPath != null)
                    .ThenByDescending(v => v.IsDefault)
                    .ThenBy(v => v.Id)
                    .FirstOrDefault() ?? defaultVariant;
            }
            else
            {
                shown = defaultVariant;
            }

            var cardName = LocalizedName.ResolveArticle(language, a.Name, a.NameEn);
            if (searchTerm is not null && shown is not null && VariantMatchesSearch(shown, searchTerm) && !string.IsNullOrWhiteSpace(shown.Name))
            {
                cardName = $"{cardName} — {shown.Name.Trim()}";
            }

            string? imgPath;
            string? fill;
            if (shown?.ImgPath is not null)
            {
                imgPath = shown.ImgPath;
                fill = shown.FillColor;
            }
            else if (defaultVariant?.ImgPath is not null)
            {
                imgPath = defaultVariant.ImgPath;
                fill = defaultVariant.FillColor;
            }
            else if (a.FirstImage is not null)
            {
                imgPath = a.FirstImage.ImgPath;
                fill = a.FirstImage.FillColor;
            }
            else
            {
                imgPath = a.ImgPath;
                fill = null;
            }

            cards.Add(new ArticleCardDto(
                a.Id,
                cardName,
                a.Slug,
                a.CategorySlug,
                ImageUrlBuilder.FromBasePath(imgPath),
                fill,
                shown?.ColorId,
                priced.Price,
                priced.ShowFrom,
                StockStateCalculator.Available,
                priced.Price.HasPromotion));
        }

        cards = (query.Sort?.ToLowerInvariant()) switch
        {
            "price_asc" => cards.OrderBy(c => c.Price.FinalPrice).ThenBy(c => c.Name).ToList(),
            "price_desc" => cards.OrderByDescending(c => c.Price.FinalPrice).ThenBy(c => c.Name).ToList(),
            "name" => cards.OrderBy(c => c.Name).ToList(),
            _ => cards.OrderByDescending(c => c.Id).ToList() // newest / default
        };

        var total = cards.Count;
        var totalPages = total == 0 ? 0 : (int)Math.Ceiling(total / (double)pageSize);
        var pageItems = cards.Skip((page - 1) * pageSize).Take(pageSize).ToList();

        return new PagedArticlesDto(pageItems, page, pageSize, total, totalPages);
    }

    private sealed record CardVariant(
        int Id,
        int? FabricMaterialId,
        int? FabricId,
        int? ColorId,
        bool IsDefault,
        string? ImgPath,
        string? FillColor,
        string? Name,
        string? ColorMk,
        string? ColorEn,
        string? FabricMk,
        string? FabricEn,
        string? FabricMaterialMk,
        string? FabricMaterialEn);

    private sealed record CardImage(string ImgPath, string? FillColor);

    private static bool VariantMatchesSearch(CardVariant v, string term) =>
        (!string.IsNullOrEmpty(v.Name) && v.Name.Contains(term, StringComparison.OrdinalIgnoreCase))
        || (!string.IsNullOrEmpty(v.ColorMk) && v.ColorMk.Contains(term, StringComparison.OrdinalIgnoreCase))
        || (!string.IsNullOrEmpty(v.ColorEn) && v.ColorEn.Contains(term, StringComparison.OrdinalIgnoreCase))
        || (!string.IsNullOrEmpty(v.FabricMk) && v.FabricMk.Contains(term, StringComparison.OrdinalIgnoreCase))
        || (!string.IsNullOrEmpty(v.FabricEn) && v.FabricEn.Contains(term, StringComparison.OrdinalIgnoreCase))
        || (!string.IsNullOrEmpty(v.FabricMaterialMk) && v.FabricMaterialMk.Contains(term, StringComparison.OrdinalIgnoreCase))
        || (!string.IsNullOrEmpty(v.FabricMaterialEn) && v.FabricMaterialEn.Contains(term, StringComparison.OrdinalIgnoreCase));

    public async Task<ArticleDetailsDto?> GetArticleBySlugAsync(string slug, string language, CancellationToken cancellationToken = default)
    {
        language = NormalizeLang(language);
        var article = await _db.Articles.AsNoTracking()
            .Include(a => a.Category)
            .Include(a => a.Attributes)
            .Include(a => a.Images)
            .Include(a => a.Materials)
                .ThenInclude(m => m.Material)
            .Include(a => a.Variants.Where(v => !v.IsDeleted && v.IsActive))
                .ThenInclude(v => v.Color)
            .Include(a => a.Variants.Where(v => !v.IsDeleted && v.IsActive))
                .ThenInclude(v => v.FabricMaterial)
            .Include(a => a.Variants.Where(v => !v.IsDeleted && v.IsActive))
                .ThenInclude(v => v.Fabric)
            .Include(a => a.Variants.Where(v => !v.IsDeleted && v.IsActive))
                .ThenInclude(v => v.VariantImages)
            .FirstOrDefaultAsync(a => a.Slug == slug && a.IsActive && !a.IsDeleted, cancellationToken);

        if (article is null)
        {
            return null;
        }

        var variantIds = article.Variants.Select(v => v.Id).ToList();
        var prices = await _pricing.GetVariantPricesAsync(variantIds, cancellationToken);
        var articlePrice = await _pricing.GetArticlePricesAsync([article.Id], cancellationToken);

        var gallery = article.Images
            .OrderBy(i => i.SortOrder).ThenBy(i => i.Id)
            .ToList();
        var imageById = gallery.ToDictionary(i => i.Id);

        var variantDtos = article.Variants
            .OrderBy(v => v.Id)
            .Select(v =>
            {
                prices.TryGetValue(v.Id, out var price);
                var effectivePrice = VariantRules.EffectivePrice(v.CustomPrice, article.Price);
                price ??= new PriceDto(effectivePrice, effectivePrice, 0, null, false, null);
                var imageIds = v.VariantImages
                    .OrderBy(vi => vi.SortOrder).ThenBy(vi => vi.ImageId)
                    .Select(vi => vi.ImageId)
                    .Where(id => id > 0)
                    .ToList();
                if (imageIds.Count == 0 && v.ImageId is int legacyId)
                {
                    imageIds.Add(legacyId);
                }

                var primaryId = imageIds.FirstOrDefault();
                var image = primaryId > 0 ? imageById.GetValueOrDefault(primaryId) : null;
                var width = VariantRules.EffectiveDimension(v.CustomWidth, article.Width);
                var height = VariantRules.EffectiveDimension(v.CustomHeight, article.Height);
                var depth = VariantRules.EffectiveDimension(v.CustomDepth, article.Depth);
                return new ArticleVariantDto(
                    v.Id,
                    v.Sku,
                    v.Name,
                    v.FabricMaterialId,
                    v.FabricMaterial is null
                        ? null
                        : LocalizedName.Resolve(language, v.FabricMaterial.NameMk, v.FabricMaterial.NameEn),
                    v.FabricId,
                    v.Fabric is null ? null : LocalizedName.Resolve(language, v.Fabric.NameMk, v.Fabric.NameEn),
                    v.ColorId,
                    v.Color is null ? null : LocalizedName.Resolve(language, v.Color.NameMk, v.Color.NameEn),
                    width,
                    height,
                    depth,
                    DimensionFormatter.Format(width, height, depth),
                    v.IsDefault,
                    primaryId > 0 ? primaryId : null,
                    imageIds,
                    image is null ? null : ImageUrlBuilder.FromBasePath(image.ImgPath),
                    image?.FillColor,
                    price,
                    StockStateCalculator.Available,
                    v.IsActive);
            }).ToList();

        // Structure materials from the article; fabric materials / fabrics / colours from active variants.
        var materials = article.Materials
            .Where(m => m.Material is { IsActive: true })
            .Select(m => m.Material)
            .DistinctBy(m => m.Id)
            .OrderBy(m => m.SortOrder).ThenBy(m => m.Id)
            .Select(m => new MaterialOptionDto(m.Id, LocalizedName.Resolve(language, m.NameMk, m.NameEn)))
            .ToList();

        var fabricMaterials = article.Variants
            .Where(v => v.FabricMaterial is { IsActive: true })
            .Select(v => v.FabricMaterial!)
            .DistinctBy(m => m.Id)
            .OrderBy(m => m.SortOrder).ThenBy(m => m.Id)
            .Select(m => new MaterialOptionDto(m.Id, LocalizedName.Resolve(language, m.NameMk, m.NameEn)))
            .ToList();

        var fabrics = article.Variants
            .Where(v => v.Fabric is { IsActive: true })
            .Select(v => v.Fabric!)
            .DistinctBy(f => f.Id)
            .OrderBy(f => f.SortOrder).ThenBy(f => f.Id)
            .Select(f => new FabricOptionDto(
                f.Id,
                LocalizedName.Resolve(language, f.NameMk, f.NameEn),
                f.HexCode,
                string.IsNullOrWhiteSpace(f.ImgPath) ? null : $"/media/{f.ImgPath.TrimStart('/')}"))
            .ToList();

        var colors = article.Variants
            .Where(v => v.Color is { IsActive: true })
            .Select(v => v.Color!)
            .DistinctBy(c => c.Id)
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .Select(c => new VariantOptionDto(c.Id, LocalizedName.Resolve(language, c.NameMk, c.NameEn), c.HexCode))
            .ToList();

        var defaultVariant = variantDtos.FirstOrDefault(v => v.IsDefault) ?? variantDtos.FirstOrDefault();
        var defaultGalleryImage = (defaultVariant?.ImageId is int defaultImageId ? imageById.GetValueOrDefault(defaultImageId) : null)
                                  ?? gallery.FirstOrDefault();
        var defaultImages = defaultGalleryImage is not null
            ? ImageUrlBuilder.FromBasePath(defaultGalleryImage.ImgPath)
            : ImageUrlBuilder.FromBasePath(article.ImgPath);

        articlePrice.TryGetValue(article.Id, out var cardPrice);
        var fallbackPrice = variantDtos.OrderBy(v => v.Price.FinalPrice).Select(v => v.Price).FirstOrDefault()
            ?? new PriceDto(0, 0, 0, null, false, null);

        return new ArticleDetailsDto(
            article.Id,
            LocalizedName.ResolveArticle(language, article.Name, article.NameEn),
            article.Slug,
            LocalizedName.ResolveOptional(language, article.Description, article.DescriptionEn),
            LocalizedName.Resolve(language, article.Category.Name, article.Category.NameEn),
            article.Category.Slug,
            defaultImages,
            defaultGalleryImage?.FillColor,
            gallery
                .Select(i => new ArticleImageDto(i.Id, i.SortOrder, ImageUrlBuilder.FromBasePath(i.ImgPath), i.FillColor))
                .ToList(),
            article.Attributes.Select(a => new ArticleAttributeDto(
                LocalizedName.Resolve(language, a.Key, a.KeyEn),
                LocalizedName.Resolve(language, a.Value, a.ValueEn))).ToList(),
            materials,
            fabricMaterials,
            fabrics,
            colors,
            variantDtos,
            defaultVariant?.Id,
            cardPrice?.Price ?? fallbackPrice,
            cardPrice?.ShowFrom ?? variantDtos.Select(v => v.Price.FinalPrice).Distinct().Count() > 1,
            variantDtos.Count == 0 ? new StockStateDto(StockStates.OutOfStock, 0) : StockStateCalculator.Available);
    }

    public async Task<SuggestResultDto> SuggestAsync(string query, string language, CancellationToken cancellationToken = default)
    {
        const int maxArticles = 6;
        const int maxCategories = 4;
        language = NormalizeLang(language);
        var term = (query ?? string.Empty).Trim();
        if (term.Length < 2)
        {
            return new SuggestResultDto([], []);
        }

        var articles = await _db.Articles.AsNoTracking()
            .Where(a => a.IsActive && !a.IsDeleted
                        && (a.Name.Contains(term)
                            || (a.NameEn != null && a.NameEn.Contains(term))
                            || a.Variants.Any(v =>
                                !v.IsDeleted
                                && v.IsActive
                                && ((v.Name != null && v.Name.Contains(term))
                                    || (v.Color != null && (v.Color.NameMk.Contains(term) || (v.Color.NameEn != null && v.Color.NameEn.Contains(term))))
                                    || (v.Fabric != null && (v.Fabric.NameMk.Contains(term) || (v.Fabric.NameEn != null && v.Fabric.NameEn.Contains(term))))
                                    || (v.FabricMaterial != null && (v.FabricMaterial.NameMk.Contains(term) || (v.FabricMaterial.NameEn != null && v.FabricMaterial.NameEn.Contains(term))))))))
            .OrderByDescending(a => a.Name.StartsWith(term) || (a.NameEn != null && a.NameEn.StartsWith(term)))
            .ThenBy(a => a.Name)
            .Take(maxArticles)
            .Select(a => new
            {
                a.Id,
                a.Name,
                a.NameEn,
                a.Slug,
                a.ImgPath,
                CategorySlug = a.Category.Slug,
                Variants = a.Variants
                    .Where(v => !v.IsDeleted && v.IsActive)
                    .Select(v => new
                    {
                        v.Id,
                        v.Name,
                        v.ColorId,
                        v.IsDefault,
                        ColorMk = v.Color != null ? v.Color.NameMk : null,
                        ColorEn = v.Color != null ? v.Color.NameEn : null,
                        FabricMk = v.Fabric != null ? v.Fabric.NameMk : null,
                        FabricEn = v.Fabric != null ? v.Fabric.NameEn : null,
                        FabricMaterialMk = v.FabricMaterial != null ? v.FabricMaterial.NameMk : null,
                        FabricMaterialEn = v.FabricMaterial != null ? v.FabricMaterial.NameEn : null,
                        ImgPath = v.Image != null ? v.Image.ImgPath : null,
                    })
                    .ToList(),
            })
            .ToListAsync(cancellationToken);

        var prices = await _pricing.GetArticlePricesAsync(articles.Select(a => a.Id).ToList(), cancellationToken);
        var articleDtos = articles
            .Where(a => prices.ContainsKey(a.Id))
            .Select(a =>
            {
                var articleName = LocalizedName.ResolveArticle(language, a.Name, a.NameEn);
                var matched = a.Variants
                    .Select(v => new
                    {
                        v.Id,
                        v.Name,
                        v.ColorId,
                        v.IsDefault,
                        v.ImgPath,
                        Hit = (!string.IsNullOrEmpty(v.Name) && v.Name.Contains(term, StringComparison.OrdinalIgnoreCase))
                              || (!string.IsNullOrEmpty(v.ColorMk) && v.ColorMk.Contains(term, StringComparison.OrdinalIgnoreCase))
                              || (!string.IsNullOrEmpty(v.ColorEn) && v.ColorEn.Contains(term, StringComparison.OrdinalIgnoreCase))
                              || (!string.IsNullOrEmpty(v.FabricMk) && v.FabricMk.Contains(term, StringComparison.OrdinalIgnoreCase))
                              || (!string.IsNullOrEmpty(v.FabricEn) && v.FabricEn.Contains(term, StringComparison.OrdinalIgnoreCase))
                              || (!string.IsNullOrEmpty(v.FabricMaterialMk) && v.FabricMaterialMk.Contains(term, StringComparison.OrdinalIgnoreCase))
                              || (!string.IsNullOrEmpty(v.FabricMaterialEn) && v.FabricMaterialEn.Contains(term, StringComparison.OrdinalIgnoreCase)),
                    })
                    .Where(v => v.Hit)
                    .OrderByDescending(v => v.ImgPath != null)
                    .ThenByDescending(v => v.IsDefault)
                    .ThenBy(v => v.Id)
                    .FirstOrDefault();

                var displayName = matched?.Name is { Length: > 0 } vn
                    ? $"{articleName} — {vn.Trim()}"
                    : articleName;
                var thumbPath = matched?.ImgPath ?? a.ImgPath;
                return new SuggestArticleDto(
                    a.Id,
                    displayName,
                    a.Slug,
                    a.CategorySlug,
                    ImageUrlBuilder.FromBasePath(thumbPath).Thumbnail,
                    prices[a.Id].Price,
                    matched?.ColorId);
            })
            .ToList();

        var categories = await _db.Categories.AsNoTracking()
            .Where(c => c.IsActive
                        && (c.Name.Contains(term) || (c.NameEn != null && c.NameEn.Contains(term))))
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .Take(maxCategories)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.NameEn,
                c.Slug,
                ParentName = c.Parent != null ? c.Parent.Name : null,
                ParentNameEn = c.Parent != null ? c.Parent.NameEn : null,
            })
            .ToListAsync(cancellationToken);

        var categoryDtos = categories
            .Select(c => new SuggestCategoryDto(
                c.Id,
                LocalizedName.Resolve(language, c.Name, c.NameEn),
                c.Slug,
                c.ParentName is null ? null : LocalizedName.Resolve(language, c.ParentName, c.ParentNameEn)))
            .ToList();

        return new SuggestResultDto(articleDtos, categoryDtos);
    }
    public async Task<IReadOnlyList<BannerDto>> GetBannersAsync(string language, CancellationToken cancellationToken = default)
    {
        language = NormalizeLang(language);
        var now = _clock.GetUtcNow().UtcDateTime;
        var promos = await _db.Promotions.AsNoTracking()
            .Where(p =>
                !p.IsDeleted
                && p.Status == PromotionStatus.Active
                && p.ShowAsBanner
                && (!p.IsLimited || (p.StartDate <= now && p.EndDate >= now)))
            .OrderByDescending(p => p.Id)
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.NameEn,
                p.ImgPath,
                ArticleSlug = p.PromotionArticles.Select(pa => pa.Article.Slug).FirstOrDefault()
            })
            .ToListAsync(cancellationToken);

        return promos.Select(p => new BannerDto(
            p.Id,
            LocalizedName.Resolve(language, p.Name, p.NameEn),
            string.IsNullOrWhiteSpace(p.ImgPath) ? null : $"/media/{p.ImgPath.TrimStart('/')}",
            p.ArticleSlug)).ToList();
    }

    private static string NormalizeLang(string? language)
        => string.IsNullOrWhiteSpace(language)
            ? "en"
            : language.Trim().ToLowerInvariant()[..Math.Min(2, language.Trim().Length)];
}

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

    public async Task<FilterOptionsDto> GetFilterOptionsAsync(string language, CancellationToken cancellationToken = default)
    {
        var cacheKey = $"filters:{NormalizeLang(language)}";
        return (await _cache.GetOrCreateAsync(cacheKey, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(
                Math.Min(_cacheOptions.ColorsMinutes, Math.Min(_cacheOptions.SizesMinutes, _cacheOptions.AnglesMinutes)));

            var colors = await _db.Colors.AsNoTracking()
                .Where(c => c.IsActive)
                .OrderBy(c => c.SortOrder)
                .Select(c => new FilterOptionDto(c.Id, LocalizedName.Resolve(language, c.NameMk, c.NameEn), c.HexCode))
                .ToListAsync(cancellationToken);

            var sizes = await _db.Sizes.AsNoTracking()
                .Where(s => s.IsActive)
                .OrderBy(s => s.SortOrder)
                .Select(s => new FilterOptionDto(s.Id, LocalizedName.Resolve(language, s.NameMk, s.NameEn), null))
                .ToListAsync(cancellationToken);

            var angles = await _db.Angles.AsNoTracking()
                .Where(a => a.IsActive)
                .OrderBy(a => a.SortOrder)
                .Select(a => new FilterOptionDto(a.Id, LocalizedName.Resolve(language, a.NameMk, a.NameEn), null))
                .ToListAsync(cancellationToken);

            return new FilterOptionsDto(colors, sizes, angles);
        }))!;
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
            var slug = query.CategorySlug.Trim();
            var matched = await _db.Categories.AsNoTracking()
                .Where(c => c.IsActive && c.Slug == slug)
                .Select(c => new { c.Id })
                .FirstOrDefaultAsync(cancellationToken);
            if (matched is null)
            {
                return new PagedArticlesDto([], page, pageSize, 0, 0);
            }

            var categoryIds = await _db.Categories.AsNoTracking()
                .Where(c => c.IsActive && (c.Id == matched.Id || c.ParentId == matched.Id))
                .Select(c => c.Id)
                .ToListAsync(cancellationToken);
            articlesQuery = articlesQuery.Where(a => categoryIds.Contains(a.CategoryId));
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            articlesQuery = articlesQuery.Where(a =>
                a.Name.Contains(term)
                || (a.NameEn != null && a.NameEn.Contains(term))
                || (a.Description != null && a.Description.Contains(term))
                || (a.DescriptionEn != null && a.DescriptionEn.Contains(term)));
        }

        if (query.ColorIds is { Count: > 0 }
            || query.SizeIds is { Count: > 0 }
            || query.AngleIds is { Count: > 0 }
            || query.InStockOnly == true)
        {
            articlesQuery = articlesQuery.Where(a => a.Variants.Any(v =>
                !v.IsDeleted
                && v.IsActive
                && (query.ColorIds == null || query.ColorIds.Count == 0 || (v.ColorId != null && query.ColorIds.Contains(v.ColorId.Value)))
                && (query.SizeIds == null || query.SizeIds.Count == 0 || (v.SizeId != null && query.SizeIds.Contains(v.SizeId.Value)))
                && (query.AngleIds == null || query.AngleIds.Count == 0 || (v.AngleId != null && query.AngleIds.Contains(v.AngleId.Value)))
                && (query.InStockOnly != true || v.Stock > 0)));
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
                Stocks = a.Variants.Where(v => !v.IsDeleted && v.IsActive).Select(v => v.Stock).ToList()
            })
            .ToListAsync(cancellationToken);

        var articleIds = candidates.Select(c => c.Id).ToList();
        var prices = await _pricing.GetArticlePricesAsync(articleIds, cancellationToken);
        var threshold = await GetLowStockThresholdAsync(cancellationToken);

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

            cards.Add(new ArticleCardDto(
                a.Id,
                LocalizedName.ResolveArticle(language, a.Name, a.NameEn),
                a.Slug,
                a.CategorySlug,
                ImageUrlBuilder.FromBasePath(a.ImgPath),
                priced.Price,
                priced.ShowFrom,
                StockStateCalculator.FromVariantStocks(a.Stocks, threshold),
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

    public async Task<ArticleDetailsDto?> GetArticleBySlugAsync(string slug, string language, CancellationToken cancellationToken = default)
    {
        language = NormalizeLang(language);
        var article = await _db.Articles.AsNoTracking()
            .Include(a => a.Category)
            .Include(a => a.Attributes)
            .Include(a => a.Variants.Where(v => !v.IsDeleted && v.IsActive))
                .ThenInclude(v => v.Size)
            .Include(a => a.Variants.Where(v => !v.IsDeleted && v.IsActive))
                .ThenInclude(v => v.Color)
            .Include(a => a.Variants.Where(v => !v.IsDeleted && v.IsActive))
                .ThenInclude(v => v.Angle)
            .FirstOrDefaultAsync(a => a.Slug == slug && a.IsActive && !a.IsDeleted, cancellationToken);

        if (article is null)
        {
            return null;
        }

        var variantIds = article.Variants.Select(v => v.Id).ToList();
        var prices = await _pricing.GetVariantPricesAsync(variantIds, cancellationToken);
        var articlePrice = await _pricing.GetArticlePricesAsync([article.Id], cancellationToken);
        var threshold = await GetLowStockThresholdAsync(cancellationToken);

        var variantDtos = article.Variants.Select(v =>
        {
            prices.TryGetValue(v.Id, out var price);
            price ??= new PriceDto(v.Price, v.Price, 0, null, false, null);
            return new ArticleVariantDto(
                v.Id,
                v.Sku,
                v.SizeId,
                v.ColorId,
                v.AngleId,
                price,
                StockStateCalculator.FromStock(v.Stock, threshold),
                v.IsActive);
        }).ToList();

        var sizes = article.Variants
            .Where(v => v.Size is not null)
            .GroupBy(v => v.SizeId!.Value)
            .Select(g => g.First().Size!)
            .OrderBy(s => s.SortOrder)
            .Select(s => new VariantOptionDto(s.Id, LocalizedName.Resolve(language, s.NameMk, s.NameEn), null))
            .ToList();

        var colors = article.Variants
            .Where(v => v.Color is not null)
            .GroupBy(v => v.ColorId!.Value)
            .Select(g => g.First().Color!)
            .OrderBy(c => c.SortOrder)
            .Select(c => new VariantOptionDto(c.Id, LocalizedName.Resolve(language, c.NameMk, c.NameEn), c.HexCode))
            .ToList();

        var angles = article.Variants
            .Where(v => v.Angle is not null)
            .GroupBy(v => v.AngleId!.Value)
            .Select(g => g.First().Angle!)
            .OrderBy(a => a.SortOrder)
            .Select(a => new VariantOptionDto(a.Id, LocalizedName.Resolve(language, a.NameMk, a.NameEn), null))
            .ToList();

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
            ImageUrlBuilder.FromBasePath(article.ImgPath),
            article.Attributes.Select(a => new ArticleAttributeDto(a.Key, a.Value)).ToList(),
            sizes,
            colors,
            angles,
            variantDtos,
            cardPrice?.Price ?? fallbackPrice,
            cardPrice?.ShowFrom ?? variantDtos.Select(v => v.Price.FinalPrice).Distinct().Count() > 1,
            StockStateCalculator.FromVariantStocks(article.Variants.Select(v => v.Stock), threshold));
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

    private async Task<int> GetLowStockThresholdAsync(CancellationToken cancellationToken)
    {
        var value = await _cache.GetOrCreateAsync("low-stock-threshold", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(_cacheOptions.PublicSettingsMinutes);
            var raw = await _db.Settings.AsNoTracking()
                .Where(s => s.Key == SettingKeys.LowStockThreshold)
                .Select(s => s.Value)
                .FirstOrDefaultAsync(cancellationToken);
            return int.TryParse(raw, out var v) ? v : 5;
        });
        return value;
    }

    private static string NormalizeLang(string? language)
        => string.IsNullOrWhiteSpace(language)
            ? "en"
            : language.Trim().ToLowerInvariant()[..Math.Min(2, language.Trim().Length)];
}

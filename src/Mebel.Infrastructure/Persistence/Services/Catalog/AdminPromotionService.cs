using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminPromotionService : IAdminPromotionService
{
    private readonly AppDbContext _db;
    private readonly IPromotionConflictService _conflicts;
    private readonly IMemoryCache _cache;
    private readonly IFileStorage _storage;
    private readonly ImageOptions _imageOptions;
    private readonly AppOptions _app;
    private readonly TimeProvider _clock;

    public AdminPromotionService(
        AppDbContext db,
        IPromotionConflictService conflicts,
        IMemoryCache cache,
        IFileStorage storage,
        IOptions<ImageOptions> imageOptions,
        IOptions<AppOptions> app,
        TimeProvider clock)
    {
        _db = db;
        _conflicts = conflicts;
        _cache = cache;
        _storage = storage;
        _imageOptions = imageOptions.Value;
        _app = app.Value;
        _clock = clock;
    }

    public async Task<IReadOnlyList<AdminPromotionListItemDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        return await _db.Promotions.AsNoTracking()
            .Where(p => !p.IsDeleted)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new AdminPromotionListItemDto(
                p.Id,
                p.Name,
                p.NameEn,
                p.DiscountType,
                p.Value,
                p.Status,
                p.IsLimited,
                p.StartDate,
                p.EndDate,
                p.ShowAsBanner,
                p.PromotionArticles.Count))
            .ToListAsync(cancellationToken);
    }

    public async Task<AdminPromotionDetailDto> GetAsync(int id, CancellationToken cancellationToken = default)
    {
        var p = await _db.Promotions.AsNoTracking()
            .Include(x => x.PromotionArticles)
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Promotion was not found.", 404);
        return Map(p);
    }

    public async Task<AdminPromotionDetailDto> CreateAsync(
        UpsertAdminPromotionRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateDiscount(request);
        var (startUtc, endUtc) = ToUtcRange(request);
        await EnsureArticlesExistAsync(request.ArticleIds, cancellationToken);
        await ResolveOrThrowConflictsAsync(null, request, startUtc, endUtc, cancellationToken);

        var now = _clock.GetUtcNow().UtcDateTime;
        var entity = new Promotion
        {
            Name = request.Name.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            ShowAsBanner = request.ShowAsBanner,
            DiscountType = request.DiscountType,
            Value = request.Value,
            Status = request.Status,
            IsLimited = request.IsLimited,
            StartDate = startUtc,
            EndDate = endUtc,
            CreatedAt = now,
        };
        foreach (var articleId in request.ArticleIds.Distinct())
        {
            entity.PromotionArticles.Add(new PromotionArticle { ArticleId = articleId });
        }

        if (request.ShowAsBanner && string.IsNullOrWhiteSpace(entity.ImgPath))
        {
            // Banner image uploaded separately after create; allow create without image for Draft,
            // but Active+banner without image is invalid.
            if (request.Status == PromotionStatus.Active)
            {
                throw new BusinessException(
                    CatalogErrorCodes.BannerImageRequired,
                    "Banner image is required when Show as banner is enabled for an Active promotion.",
                    400);
            }
        }

        _db.Promotions.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(entity.Id, cancellationToken);
    }

    public async Task<AdminPromotionDetailDto> UpdateAsync(
        int id,
        UpsertAdminPromotionRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateDiscount(request);
        var (startUtc, endUtc) = ToUtcRange(request);
        await EnsureArticlesExistAsync(request.ArticleIds, cancellationToken);

        var entity = await _db.Promotions.AsTracking()
            .Include(p => p.PromotionArticles)
            .FirstOrDefaultAsync(p => p.Id == id && !p.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Promotion was not found.", 404);

        await ResolveOrThrowConflictsAsync(id, request, startUtc, endUtc, cancellationToken);

        if (request.ShowAsBanner
            && request.Status == PromotionStatus.Active
            && string.IsNullOrWhiteSpace(entity.ImgPath))
        {
            throw new BusinessException(
                CatalogErrorCodes.BannerImageRequired,
                "Banner image is required when Show as banner is enabled for an Active promotion.",
                400);
        }

        entity.Name = request.Name.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.ShowAsBanner = request.ShowAsBanner;
        entity.DiscountType = request.DiscountType;
        entity.Value = request.Value;
        entity.Status = request.Status;
        entity.IsLimited = request.IsLimited;
        entity.StartDate = startUtc;
        entity.EndDate = endUtc;
        entity.UpdatedAt = _clock.GetUtcNow().UtcDateTime;

        var desired = request.ArticleIds.Distinct().ToHashSet();
        var existing = entity.PromotionArticles.ToList();
        foreach (var row in existing.Where(pa => !desired.Contains(pa.ArticleId)))
        {
            entity.PromotionArticles.Remove(row);
            _db.Set<PromotionArticle>().Remove(row);
        }

        var have = entity.PromotionArticles.Select(pa => pa.ArticleId).ToHashSet();
        foreach (var articleId in desired.Where(id => !have.Contains(id)))
        {
            entity.PromotionArticles.Add(new PromotionArticle { PromotionId = entity.Id, ArticleId = articleId });
        }

        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    public async Task SoftDeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Promotions.AsTracking()
            .FirstOrDefaultAsync(p => p.Id == id && !p.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Promotion was not found.", 404);
        entity.IsDeleted = true;
        entity.Status = PromotionStatus.Inactive;
        entity.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
    }

    public async Task<AdminPromotionDetailDto> SetBannerImageAsync(
        int id,
        Stream image,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.Promotions.AsTracking()
            .FirstOrDefaultAsync(p => p.Id == id && !p.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Promotion was not found.", 404);

        if (image.CanSeek && image.Length > _imageOptions.MaxUploadBytes)
        {
            throw new BusinessException(CatalogErrorCodes.ImageTooLarge, "Image exceeds the maximum upload size.", 400);
        }

        await using var ms = new MemoryStream();
        await image.CopyToAsync(ms, cancellationToken);
        var bytes = ms.ToArray();

        // Soft dimension check via Magick would be ideal; validate content type by extension for now.
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        if (ext is not (".jpg" or ".jpeg" or ".png" or ".webp"))
        {
            throw new BusinessException(CatalogErrorCodes.InvalidImage, "Unsupported image type.", 400);
        }

        var relative = $"banners/promo-{entity.Id}.webp";
        // Re-encode as webp using Magick through a tiny inline path via IImageProcessor article API is wrong sizes.
        // Store original bytes as webp-named file; MagickImageProcessor only does article sizes.
        // Use Magick directly would couple Infrastructure — instead save bytes as-is with .webp name when already webp,
        // or store jpg/png path. Schema allows ImgPath string; shop serves /media/{ImgPath}.
        relative = $"banners/promo-{entity.Id}{ext}";
        await using var upload = new MemoryStream(bytes);
        await _storage.SaveAsync(upload, relative, cancellationToken);
        entity.ImgPath = relative;
        entity.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    private async Task ResolveOrThrowConflictsAsync(
        int? excludeId,
        UpsertAdminPromotionRequest request,
        DateTime? startUtc,
        DateTime? endUtc,
        CancellationToken cancellationToken)
    {
        var conflicts = await _conflicts.FindConflictsAsync(
            new PromotionConflictQuery
            {
                ExcludePromotionId = excludeId,
                Status = request.Status,
                IsLimited = request.IsLimited,
                StartDateUtc = startUtc,
                EndDateUtc = endUtc,
                ArticleIds = request.ArticleIds,
            },
            cancellationToken);

        if (conflicts.Count == 0)
        {
            return;
        }

        if (string.Equals(request.ResolveConflicts, PromotionResolveConflicts.DeleteExisting, StringComparison.Ordinal))
        {
            var promoIds = conflicts.Select(c => c.ExistingPromotionId).Distinct().ToList();
            var toDelete = await _db.Promotions.AsTracking()
                .Where(p => promoIds.Contains(p.Id) && !p.IsDeleted)
                .ToListAsync(cancellationToken);
            var now = _clock.GetUtcNow().UtcDateTime;
            foreach (var p in toDelete)
            {
                p.IsDeleted = true;
                p.Status = PromotionStatus.Inactive;
                p.UpdatedAt = now;
            }

            await _db.SaveChangesAsync(cancellationToken);
            return;
        }

        throw new BusinessException(
            CatalogErrorCodes.PromotionConflict,
            "One or more articles are already in another active promotion.",
            409,
            new { conflicts });
    }

    private (DateTime? StartUtc, DateTime? EndUtc) ToUtcRange(UpsertAdminPromotionRequest request)
    {
        if (!request.IsLimited)
        {
            return (null, null);
        }

        if (request.StartDate is null || request.EndDate is null)
        {
            throw new BusinessException(
                CatalogErrorCodes.InvalidPromotionDates,
                "Limited promotions require start and end dates.",
                400);
        }

        var tz = StoreTimeZone.Resolve(_app.StoreTimeZone);
        var startUtc = ToUtc(request.StartDate.Value, tz);
        var endUtc = ToUtc(request.EndDate.Value, tz);
        if (endUtc <= startUtc)
        {
            throw new BusinessException(
                CatalogErrorCodes.InvalidPromotionDates,
                "End date must be after start date.",
                400);
        }

        return (startUtc, endUtc);
    }

    private static DateTime ToUtc(DateTime value, TimeZoneInfo tz)
    {
        return value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(value, DateTimeKind.Unspecified), tz),
        };
    }

    private static void ValidateDiscount(UpsertAdminPromotionRequest request)
    {
        if (request.DiscountType == DiscountType.Percent && (request.Value < 1 || request.Value > 100))
        {
            throw new BusinessException(
                CatalogErrorCodes.InvalidDiscountValue,
                "Percent discount must be between 1 and 100.",
                400);
        }

        if (request.Value <= 0)
        {
            throw new BusinessException(
                CatalogErrorCodes.InvalidDiscountValue,
                "Discount value must be greater than zero.",
                400);
        }
    }

    private async Task EnsureArticlesExistAsync(IEnumerable<int> articleIds, CancellationToken cancellationToken)
    {
        var ids = articleIds.Distinct().ToList();
        var count = await _db.Articles.AsNoTracking()
            .CountAsync(a => ids.Contains(a.Id) && !a.IsDeleted, cancellationToken);
        if (count != ids.Count)
        {
            throw new BusinessException(CatalogErrorCodes.NotFound, "One or more articles were not found.", 404);
        }
    }

    private static AdminPromotionDetailDto Map(Promotion p)
    {
        var bannerUrl = string.IsNullOrWhiteSpace(p.ImgPath) ? null : $"/media/{p.ImgPath.TrimStart('/')}";
        return new AdminPromotionDetailDto(
            p.Id,
            p.Name,
            p.NameEn,
            p.ShowAsBanner,
            p.ImgPath,
            bannerUrl,
            p.DiscountType,
            p.Value,
            p.Status,
            p.IsLimited,
            p.StartDate,
            p.EndDate,
            p.PromotionArticles.Select(pa => pa.ArticleId).ToList(),
            p.CreatedAt,
            p.UpdatedAt);
    }

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

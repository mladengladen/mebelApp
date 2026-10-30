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
    private readonly IImageProcessor _images;
    private readonly ImageOptions _imageOptions;
    private readonly AppOptions _app;
    private readonly TimeProvider _clock;

    public AdminPromotionService(
        AppDbContext db,
        IPromotionConflictService conflicts,
        IMemoryCache cache,
        IFileStorage storage,
        IImageProcessor images,
        IOptions<ImageOptions> imageOptions,
        IOptions<AppOptions> app,
        TimeProvider clock)
    {
        _db = db;
        _conflicts = conflicts;
        _cache = cache;
        _storage = storage;
        _images = images;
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
        await EnsureUniqueNameAsync(request, excludeId: null, cancellationToken);
        var articleLines = DistinctArticles(request);
        await EnsureArticlesExistAsync(articleLines.Select(a => a.ArticleId), cancellationToken);
        await ResolveOrThrowConflictsAsync(null, request, startUtc, endUtc, cancellationToken);

        var summary = articleLines[0];
        var now = _clock.GetUtcNow().UtcDateTime;
        var entity = new Promotion
        {
            Name = request.Name.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            ShowAsBanner = request.ShowAsBanner,
            DiscountType = summary.DiscountType,
            Value = summary.Value,
            Status = request.Status,
            IsLimited = request.IsLimited,
            StartDate = startUtc,
            EndDate = endUtc,
            CreatedAt = now,
        };
        foreach (var line in articleLines)
        {
            entity.PromotionArticles.Add(new PromotionArticle
            {
                ArticleId = line.ArticleId,
                DiscountType = line.DiscountType,
                Value = line.Value,
            });
        }

        ApplyStagedBanner(entity, request.BannerStagingId);

        // CK_Promotions_Banner: ShowAsBanner requires ImgPath. Stage via POST .../banner/stage first.
        if (request.ShowAsBanner && string.IsNullOrWhiteSpace(entity.ImgPath))
        {
            throw new BusinessException(
                CatalogErrorCodes.BannerImageRequired,
                "Banner image is required when Show as banner is enabled. Stage the banner before saving.",
                400);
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
        await EnsureUniqueNameAsync(request, id, cancellationToken);
        var articleLines = DistinctArticles(request);
        await EnsureArticlesExistAsync(articleLines.Select(a => a.ArticleId), cancellationToken);

        var entity = await _db.Promotions.AsTracking()
            .Include(p => p.PromotionArticles)
            .FirstOrDefaultAsync(p => p.Id == id && !p.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Promotion was not found.", 404);

        await ResolveOrThrowConflictsAsync(id, request, startUtc, endUtc, cancellationToken);

        ApplyStagedBanner(entity, request.BannerStagingId);

        // Same CK_Promotions_Banner rule as create: banner flag implies a stored image.
        if (request.ShowAsBanner && string.IsNullOrWhiteSpace(entity.ImgPath))
        {
            throw new BusinessException(
                CatalogErrorCodes.BannerImageRequired,
                "Banner image is required when Show as banner is enabled. Stage the banner before saving.",
                400);
        }

        var summary = articleLines[0];
        entity.Name = request.Name.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.ShowAsBanner = request.ShowAsBanner;
        entity.DiscountType = summary.DiscountType;
        entity.Value = summary.Value;
        entity.Status = request.Status;
        entity.IsLimited = request.IsLimited;
        entity.StartDate = startUtc;
        entity.EndDate = endUtc;
        entity.UpdatedAt = _clock.GetUtcNow().UtcDateTime;

        var desired = articleLines.ToDictionary(a => a.ArticleId);
        var existing = entity.PromotionArticles.ToList();
        foreach (var row in existing.Where(pa => !desired.ContainsKey(pa.ArticleId)))
        {
            entity.PromotionArticles.Remove(row);
            _db.Set<PromotionArticle>().Remove(row);
        }

        foreach (var line in articleLines)
        {
            var row = entity.PromotionArticles.FirstOrDefault(pa => pa.ArticleId == line.ArticleId);
            if (row is null)
            {
                entity.PromotionArticles.Add(new PromotionArticle
                {
                    PromotionId = entity.Id,
                    ArticleId = line.ArticleId,
                    DiscountType = line.DiscountType,
                    Value = line.Value,
                });
            }
            else
            {
                row.DiscountType = line.DiscountType;
                row.Value = line.Value;
            }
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

        var relative = $"banners/promo-{entity.Id}-{Guid.NewGuid():N}.webp";
        await ProcessBannerAsync(image, fileName, relative, cancellationToken);
        entity.ImgPath = relative;
        entity.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    public async Task<StagedBannerDto> StageBannerImageAsync(
        Stream image,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var stagingId = Guid.NewGuid();
        var relative = StagedBannerPath(stagingId);
        await ProcessBannerAsync(image, fileName, relative, cancellationToken);
        return new StagedBannerDto(stagingId, $"/media/{relative}");
    }

    /// <summary>Validates size/extension/3:1 ratio, then writes the fixed-size banner WebP.</summary>
    private async Task ProcessBannerAsync(Stream image, string fileName, string relativePath, CancellationToken cancellationToken)
    {
        if (image.CanSeek && image.Length > _imageOptions.MaxUploadBytes)
        {
            throw new BusinessException(CatalogErrorCodes.ImageTooLarge, "Image exceeds the maximum upload size.", 400);
        }

        ImageRules.EnsureAllowedExtension(fileName);

        await using var ms = new MemoryStream();
        await image.CopyToAsync(ms, cancellationToken);
        var bytes = ms.ToArray();
        if (bytes.LongLength > _imageOptions.MaxUploadBytes)
        {
            throw new BusinessException(CatalogErrorCodes.ImageTooLarge, "Image exceeds the maximum upload size.", 400);
        }

        var size = await _images.ReadDimensionsAsync(bytes, cancellationToken);
        ImageRules.EnsureBannerImage(size, _imageOptions);

        await using var upload = new MemoryStream(bytes);
        await _images.ProcessBannerImageAsync(upload, relativePath, cancellationToken);
    }

    private static string StagedBannerPath(Guid stagingId) => $"banners/staged-{stagingId:N}.webp";

    /// <summary>Applies a staged banner (uploaded via the stage endpoint) to the promotion.</summary>
    private void ApplyStagedBanner(Promotion entity, Guid? stagingId)
    {
        if (stagingId is not Guid sid)
        {
            return;
        }

        var relative = StagedBannerPath(sid);
        if (!_storage.Exists(relative))
        {
            throw new BusinessException(CatalogErrorCodes.ImageNotFound, "Staged banner image was not found.", 400);
        }

        entity.ImgPath = relative;
    }

    private async Task EnsureUniqueNameAsync(
        UpsertAdminPromotionRequest request,
        int? excludeId,
        CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        if (await _db.Promotions.AsNoTracking().AnyAsync(
                p => !p.IsDeleted && p.Name == name && (!excludeId.HasValue || p.Id != excludeId.Value),
                cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A promotion with this name already exists.",
                400,
                new { field = "name" });
        }

        var nameEn = NormalizeOptional(request.NameEn);
        if (nameEn is not null && await _db.Promotions.AsNoTracking().AnyAsync(
                p => !p.IsDeleted && p.NameEn == nameEn && (!excludeId.HasValue || p.Id != excludeId.Value),
                cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A promotion with this English name already exists.",
                400,
                new { field = "nameEn" });
        }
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
                ArticleIds = request.Articles.Select(a => a.ArticleId).ToList(),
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
        if (request.Articles.Count == 0)
        {
            throw new BusinessException(
                CatalogErrorCodes.ValidationFailed,
                "At least one article is required.",
                400);
        }

        foreach (var line in request.Articles)
        {
            if (line.DiscountType == DiscountType.Percent && (line.Value < 1 || line.Value > 100))
            {
                throw new BusinessException(
                    CatalogErrorCodes.InvalidDiscountValue,
                    "Percent discount must be between 1 and 100.",
                    400);
            }

            if (line.Value <= 0)
            {
                throw new BusinessException(
                    CatalogErrorCodes.InvalidDiscountValue,
                    "Discount value must be greater than zero.",
                    400);
            }
        }
    }

    private static List<UpsertAdminPromotionArticleRequest> DistinctArticles(UpsertAdminPromotionRequest request)
        => request.Articles
            .GroupBy(a => a.ArticleId)
            .Select(g => g.Last())
            .ToList();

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
        var articles = p.PromotionArticles
            .Select(pa => new AdminPromotionArticleDto(pa.ArticleId, pa.DiscountType, pa.Value))
            .ToList();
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
            articles,
            p.CreatedAt,
            p.UpdatedAt);
    }

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

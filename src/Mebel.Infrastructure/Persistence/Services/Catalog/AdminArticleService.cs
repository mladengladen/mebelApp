using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminArticleService : IAdminArticleService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;
    private readonly IImageProcessor _images;
    private readonly IFileStorage _storage;
    private readonly ImageOptions _imageOptions;
    private readonly PagingOptions _paging;
    private readonly TimeProvider _clock;

    public AdminArticleService(
        AppDbContext db,
        IMemoryCache cache,
        IImageProcessor images,
        IFileStorage storage,
        IOptions<ImageOptions> imageOptions,
        IOptions<PagingOptions> paging,
        TimeProvider clock)
    {
        _db = db;
        _cache = cache;
        _images = images;
        _storage = storage;
        _imageOptions = imageOptions.Value;
        _paging = paging.Value;
        _clock = clock;
    }

    public async Task<AdminArticleListResponse> ListAsync(AdminArticleListQuery query, CancellationToken cancellationToken = default)
    {
        var page = query.Page < 1 ? 1 : query.Page;
        var pageSize = query.PageSize < 1
            ? _paging.DefaultPageSize
            : Math.Min(query.PageSize, _paging.MaxPageSize);

        var q = _db.Articles.AsNoTracking().Where(a => !a.IsDeleted);
        if (query.CategoryId is int catId)
        {
            q = q.Where(a => a.CategoryId == catId);
        }

        if (query.IsActive is bool active)
        {
            q = q.Where(a => a.IsActive == active);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            q = q.Where(a =>
                a.Name.Contains(term)
                || (a.NameEn != null && a.NameEn.Contains(term))
                || a.Slug.Contains(term));
        }

        var total = await q.CountAsync(cancellationToken);
        var items = await q
            .OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(a => new
            {
                a.Id,
                a.Name,
                a.NameEn,
                a.Slug,
                a.CategoryId,
                CategoryName = a.Category.Name,
                a.IsActive,
                VariantCount = a.Variants.Count(v => !v.IsDeleted),
                a.ImgPath,
                a.CreatedAt,
            })
            .ToListAsync(cancellationToken);

        return new AdminArticleListResponse(
            items.Select(a =>
            {
                var urls = ImageUrlBuilder.FromBasePath(a.ImgPath);
                return new AdminArticleListItemDto(
                    a.Id, a.Name, a.NameEn, a.Slug, a.CategoryId, a.CategoryName,
                    a.IsActive, a.VariantCount, urls.Thumbnail, a.CreatedAt);
            }).ToList(),
            total,
            page,
            pageSize);
    }

    public async Task<AdminArticleDetailDto> GetAsync(int id, CancellationToken cancellationToken = default)
    {
        var article = await _db.Articles.AsNoTracking()
            .Include(a => a.Attributes)
            .Include(a => a.Variants)
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);
        return MapDetail(article);
    }

    public async Task<AdminArticleDetailDto> CreateAsync(
        UpsertAdminArticleRequest request,
        CancellationToken cancellationToken = default)
    {
        await EnsureCategoryExistsAsync(request.CategoryId, cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;
        var slug = await EnsureUniqueArticleSlugAsync(request.Slug, request.Name, excludeId: null, cancellationToken);
        var article = new Article
        {
            CategoryId = request.CategoryId,
            Name = request.Name.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            Slug = slug,
            Description = NormalizeOptional(request.Description),
            DescriptionEn = NormalizeOptional(request.DescriptionEn),
            IsActive = request.IsActive,
            CreatedAt = now,
        };

        ApplyAttributes(article, request.Attributes);
        await ApplyVariantsAsync(article, request.Variants, isCreate: true, cancellationToken);

        _db.Articles.Add(article);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(article.Id, cancellationToken);
    }

    public async Task<AdminArticleDetailDto> UpdateAsync(
        int id,
        UpsertAdminArticleRequest request,
        CancellationToken cancellationToken = default)
    {
        await EnsureCategoryExistsAsync(request.CategoryId, cancellationToken);
        var article = await _db.Articles.AsTracking()
            .Include(a => a.Attributes)
            .Include(a => a.Variants)
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);

        article.CategoryId = request.CategoryId;
        article.Name = request.Name.Trim();
        article.NameEn = NormalizeOptional(request.NameEn);
        article.Slug = await EnsureUniqueArticleSlugAsync(request.Slug, request.Name, id, cancellationToken);
        article.Description = NormalizeOptional(request.Description);
        article.DescriptionEn = NormalizeOptional(request.DescriptionEn);
        article.IsActive = request.IsActive;
        article.UpdatedAt = _clock.GetUtcNow().UtcDateTime;

        ApplyAttributes(article, request.Attributes);
        await ApplyVariantsAsync(article, request.Variants, isCreate: false, cancellationToken);

        try
        {
            await _db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new BusinessException(
                CatalogErrorCodes.ConcurrencyConflict,
                "This variant was changed in the meantime. Reload and try again.",
                409);
        }

        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    public async Task SoftDeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var article = await _db.Articles.AsTracking()
            .Include(a => a.Variants)
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);

        var now = _clock.GetUtcNow().UtcDateTime;
        article.IsDeleted = true;
        article.IsActive = false;
        article.UpdatedAt = now;
        foreach (var v in article.Variants.Where(v => !v.IsDeleted))
        {
            v.IsDeleted = true;
            v.IsActive = false;
        }

        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
    }

    public async Task<AdminArticleDetailDto> SetImageAsync(
        int id,
        Stream image,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var article = await _db.Articles.AsTracking()
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);

        if (image.CanSeek)
        {
            if (image.Length > _imageOptions.MaxUploadBytes)
            {
                throw new BusinessException(CatalogErrorCodes.ImageTooLarge, "Image exceeds the maximum upload size.", 400);
            }
        }

        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        if (ext is not (".jpg" or ".jpeg" or ".png" or ".webp"))
        {
            throw new BusinessException(CatalogErrorCodes.InvalidImage, "Unsupported image type.", 400);
        }

        var basePath = $"articles/{article.Slug}-{article.Id}";
        await _images.ProcessArticleImageAsync(image, basePath, cancellationToken);
        article.ImgPath = basePath;
        article.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    private async Task ApplyVariantsAsync(
        Article article,
        List<UpsertAdminVariantRequest> requests,
        bool isCreate,
        CancellationToken cancellationToken)
    {
        // Duplicate option combos within the request (non-deleted).
        var activeReqs = requests.Where(r => !r.Delete).ToList();
        var dupInRequest = activeReqs
            .GroupBy(r => OptionKey(r.SizeId, r.ColorId, r.AngleId))
            .FirstOrDefault(g => g.Count() > 1);
        if (dupInRequest is not null)
        {
            throw new BusinessException(
                CatalogErrorCodes.VariantAlreadyExists,
                "This variant already exists.",
                400);
        }

        var skuDup = activeReqs
            .GroupBy(r => r.Sku.Trim(), StringComparer.OrdinalIgnoreCase)
            .FirstOrDefault(g => g.Count() > 1);
        if (skuDup is not null)
        {
            throw new BusinessException(CatalogErrorCodes.SkuAlreadyExists, "Duplicate SKU in the request.", 400);
        }

        foreach (var req in requests)
        {
            if (req.Delete)
            {
                if (req.Id is null)
                {
                    continue;
                }

                var existing = article.Variants.FirstOrDefault(v => v.Id == req.Id.Value && !v.IsDeleted)
                    ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Variant was not found.", 404);
                ApplyRowVersion(existing, req.RowVersionBase64);
                existing.IsDeleted = true;
                existing.IsActive = false;
                continue;
            }

            await EnsureOptionIdsExistAsync(req, cancellationToken);

            if (req.Id is int existingId)
            {
                var existing = article.Variants.FirstOrDefault(v => v.Id == existingId && !v.IsDeleted)
                    ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Variant was not found.", 404);
                ApplyRowVersion(existing, req.RowVersionBase64);
                await EnsureVariantUniqueAsync(article, req, existingId, cancellationToken);
                await EnsureSkuUniqueAsync(req.Sku, existingId, cancellationToken);
                existing.Sku = req.Sku.Trim();
                existing.SizeId = req.SizeId;
                existing.ColorId = req.ColorId;
                existing.AngleId = req.AngleId;
                existing.Price = req.Price;
                existing.Stock = req.Stock;
                existing.IsActive = req.IsActive;
            }
            else
            {
                await EnsureVariantUniqueAsync(article, req, excludeVariantId: null, cancellationToken);
                await EnsureSkuUniqueAsync(req.Sku, excludeVariantId: null, cancellationToken);
                article.Variants.Add(new ArticleVariant
                {
                    Sku = req.Sku.Trim(),
                    SizeId = req.SizeId,
                    ColorId = req.ColorId,
                    AngleId = req.AngleId,
                    Price = req.Price,
                    Stock = req.Stock,
                    IsActive = req.IsActive,
                });
            }
        }

        if (isCreate && article.Variants.Count == 0)
        {
            // Allow creating without variants; admin can add later.
        }
    }

    private static void ApplyAttributes(Article article, List<AdminArticleAttributeDto> attributes)
    {
        article.Attributes.Clear();
        foreach (var a in attributes)
        {
            if (string.IsNullOrWhiteSpace(a.Key) || string.IsNullOrWhiteSpace(a.Value))
            {
                continue;
            }

            article.Attributes.Add(new ArticleAttribute
            {
                Key = a.Key.Trim(),
                Value = a.Value.Trim(),
            });
        }
    }

    private async Task EnsureCategoryExistsAsync(int categoryId, CancellationToken cancellationToken)
    {
        var exists = await _db.Categories.AsNoTracking().AnyAsync(c => c.Id == categoryId, cancellationToken);
        if (!exists)
        {
            throw new BusinessException(CatalogErrorCodes.NotFound, "Category was not found.", 404);
        }
    }

    private async Task EnsureOptionIdsExistAsync(UpsertAdminVariantRequest req, CancellationToken cancellationToken)
    {
        if (req.SizeId is int sizeId
            && !await _db.Sizes.AsNoTracking().AnyAsync(s => s.Id == sizeId, cancellationToken))
        {
            throw new BusinessException(CatalogErrorCodes.NotFound, "Size was not found.", 404);
        }

        if (req.ColorId is int colorId
            && !await _db.Colors.AsNoTracking().AnyAsync(c => c.Id == colorId, cancellationToken))
        {
            throw new BusinessException(CatalogErrorCodes.NotFound, "Color was not found.", 404);
        }

        if (req.AngleId is int angleId
            && !await _db.Angles.AsNoTracking().AnyAsync(a => a.Id == angleId, cancellationToken))
        {
            throw new BusinessException(CatalogErrorCodes.NotFound, "Angle was not found.", 404);
        }
    }

    private async Task EnsureVariantUniqueAsync(
        Article article,
        UpsertAdminVariantRequest req,
        int? excludeVariantId,
        CancellationToken cancellationToken)
    {
        var key = OptionKey(req.SizeId, req.ColorId, req.AngleId);
        var memoryConflict = article.Variants.Any(v =>
            !v.IsDeleted
            && (!excludeVariantId.HasValue || v.Id != excludeVariantId.Value)
            && OptionKey(v.SizeId, v.ColorId, v.AngleId) == key);

        var dbConflict = article.Id > 0 && await _db.ArticleVariants.AsNoTracking()
            .AnyAsync(
                v => v.ArticleId == article.Id
                     && !v.IsDeleted
                     && v.SizeId == req.SizeId
                     && v.ColorId == req.ColorId
                     && v.AngleId == req.AngleId
                     && (!excludeVariantId.HasValue || v.Id != excludeVariantId.Value),
                cancellationToken);

        if (memoryConflict || dbConflict)
        {
            throw new BusinessException(
                CatalogErrorCodes.VariantAlreadyExists,
                "This variant already exists.",
                400);
        }
    }

    private async Task EnsureSkuUniqueAsync(string sku, int? excludeVariantId, CancellationToken cancellationToken)
    {
        var trimmed = sku.Trim();
        var exists = await _db.ArticleVariants.AsNoTracking()
            .AnyAsync(
                v => !v.IsDeleted
                     && v.Sku == trimmed
                     && (!excludeVariantId.HasValue || v.Id != excludeVariantId.Value),
                cancellationToken);
        if (exists)
        {
            throw new BusinessException(CatalogErrorCodes.SkuAlreadyExists, "This SKU is already in use.", 400);
        }
    }

    private async Task<string> EnsureUniqueArticleSlugAsync(
        string? requestedSlug,
        string name,
        int? excludeId,
        CancellationToken cancellationToken)
    {
        var allowReuse = await GetAllowDeletedSlugReuseAsync(cancellationToken);
        var baseSlug = string.IsNullOrWhiteSpace(requestedSlug)
            ? SlugHelper.FromName(name)
            : SlugHelper.FromName(requestedSlug);
        var slug = baseSlug;
        var n = 2;
        while (true)
        {
            var q = _db.Articles.AsNoTracking().Where(a => a.Slug == slug);
            if (!allowReuse)
            {
                // Slug must be unique even among deleted.
            }
            else
            {
                q = q.Where(a => !a.IsDeleted);
            }

            if (excludeId.HasValue)
            {
                q = q.Where(a => a.Id != excludeId.Value);
            }

            if (!await q.AnyAsync(cancellationToken))
            {
                return slug;
            }

            slug = $"{baseSlug}-{n++}";
        }
    }

    private async Task<bool> GetAllowDeletedSlugReuseAsync(CancellationToken cancellationToken)
    {
        var raw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.AllowDeletedSlugReuse)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(raw))
        {
            return true;
        }

        return raw.Trim() switch
        {
            "1" => true,
            "0" => false,
            _ => bool.TryParse(raw, out var b) && b,
        };
    }

    private static void ApplyRowVersion(ArticleVariant variant, string? rowVersionBase64)
    {
        if (string.IsNullOrWhiteSpace(rowVersionBase64))
        {
            return;
        }

        try
        {
            variant.RowVersion = Convert.FromBase64String(rowVersionBase64);
        }
        catch (FormatException)
        {
            throw new BusinessException(CatalogErrorCodes.ConcurrencyConflict, "Invalid concurrency token.", 409);
        }
    }

    private static AdminArticleDetailDto MapDetail(Article article)
    {
        var urls = ImageUrlBuilder.FromBasePath(article.ImgPath);
        return new AdminArticleDetailDto(
            article.Id,
            article.CategoryId,
            article.Name,
            article.NameEn,
            article.Slug,
            article.Description,
            article.DescriptionEn,
            article.IsActive,
            article.ImgPath,
            urls.Thumbnail,
            urls.Card,
            urls.Full,
            article.Attributes.Select(a => new AdminArticleAttributeDto(a.Key, a.Value)).ToList(),
            article.Variants
                .Where(v => !v.IsDeleted)
                .OrderBy(v => v.Id)
                .Select(v => new AdminVariantDto(
                    v.Id,
                    v.Sku,
                    v.SizeId,
                    v.ColorId,
                    v.AngleId,
                    v.Price,
                    v.Stock,
                    v.IsActive,
                    v.IsDeleted,
                    v.RowVersion.Length == 0 ? null : Convert.ToBase64String(v.RowVersion)))
                .ToList(),
            article.CreatedAt,
            article.UpdatedAt);
    }

    private static string OptionKey(int? sizeId, int? colorId, int? angleId)
        => $"{sizeId?.ToString() ?? "_"}|{colorId?.ToString() ?? "_"}|{angleId?.ToString() ?? "_"}";

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

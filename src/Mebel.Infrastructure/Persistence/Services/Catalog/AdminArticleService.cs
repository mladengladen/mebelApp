using System.Text;
using System.Text.RegularExpressions;
using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Application.Features.Catalog.Dtos;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminArticleService : IAdminArticleService
{
    private const string GalleryFolder = "articles/gallery";
    private static readonly Regex HexColor = new("^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$", RegexOptions.Compiled);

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

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            q = q.Where(a =>
                a.Name.Contains(term)
                || (a.NameEn != null && a.NameEn.Contains(term))
                || a.Slug.Contains(term));
        }

        // Chip counts: same search/category scope, ignore isActive filter.
        var allCount = await q.CountAsync(cancellationToken);
        var activeCount = await q.CountAsync(a => a.IsActive, cancellationToken);
        var inactiveCount = allCount - activeCount;

        if (query.IsActive is bool active)
        {
            q = q.Where(a => a.IsActive == active);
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
                a.Price,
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
                    a.IsActive, a.VariantCount, a.Price, urls.Thumbnail, a.CreatedAt);
            }).ToList(),
            total,
            page,
            pageSize,
            allCount,
            activeCount,
            inactiveCount);
    }

    public async Task<AdminArticleDetailDto> GetAsync(int id, CancellationToken cancellationToken = default)
    {
        var article = await _db.Articles.AsNoTracking()
            .Include(a => a.Attributes)
            .Include(a => a.Images)
            .Include(a => a.Materials)
            .Include(a => a.FabricMaterials)
            .Include(a => a.Fabrics)
            .Include(a => a.Colors)
            .Include(a => a.Variants)
                .ThenInclude(v => v.VariantImages)
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);
        return MapDetail(article);
    }

    public async Task<AdminArticleDetailDto> CreateAsync(
        UpsertAdminArticleRequest request,
        CancellationToken cancellationToken = default)
    {
        await EnsureCategoryExistsAsync(request.CategoryId, cancellationToken);
        await EnsureUniqueNameAsync(request, excludeId: null, cancellationToken);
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

        ApplyDefaults(article, request);
        ApplySpecifications(article, request.Specifications);
        var selected = await ApplyOptionsAsync(article, request, cancellationToken);
        var staged = ApplyImages(article, request.Images, now, out _);
        await ApplyVariantsAsync(article, request.Variants, staged, selected, cancellationToken);
        DeriveImgPath(article);

        _db.Articles.Add(article);
        try
        {
            await _db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (TryMapUniqueViolation(ex) is { } mapped)
        {
            throw mapped;
        }

        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(article.Id, cancellationToken);
    }

    public async Task<AdminArticleDetailDto> UpdateAsync(
        int id,
        UpsertAdminArticleRequest request,
        CancellationToken cancellationToken = default)
    {
        await EnsureCategoryExistsAsync(request.CategoryId, cancellationToken);
        await EnsureUniqueNameAsync(request, id, cancellationToken);
        var article = await _db.Articles.AsTracking()
            .Include(a => a.Attributes)
            .Include(a => a.Images)
            .Include(a => a.Materials)
            .Include(a => a.FabricMaterials)
            .Include(a => a.Fabrics)
            .Include(a => a.Colors)
            .Include(a => a.Variants)
                .ThenInclude(v => v.VariantImages)
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);

        var now = _clock.GetUtcNow().UtcDateTime;
        article.CategoryId = request.CategoryId;
        article.Name = request.Name.Trim();
        article.NameEn = NormalizeOptional(request.NameEn);
        article.Slug = await EnsureUniqueArticleSlugAsync(request.Slug, request.Name, id, cancellationToken);
        article.Description = NormalizeOptional(request.Description);
        article.DescriptionEn = NormalizeOptional(request.DescriptionEn);
        article.IsActive = request.IsActive;
        article.UpdatedAt = now;

        ApplyDefaults(article, request);
        ApplySpecifications(article, request.Specifications);
        var selected = await ApplyOptionsAsync(article, request, cancellationToken);
        var staged = ApplyImages(article, request.Images, now, out var removedImagePaths);
        await ApplyVariantsAsync(article, request.Variants, staged, selected, cancellationToken);
        DeriveImgPath(article);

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
        catch (DbUpdateException ex) when (TryMapUniqueViolation(ex) is { } mapped)
        {
            throw mapped;
        }

        await DeleteImageFilesAsync(removedImagePaths, cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    public async Task SoftDeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var article = await _db.Articles.AsTracking()
            .Include(a => a.Variants)
                .ThenInclude(v => v.VariantImages)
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

    public async Task<AdminArticleActiveDto> SetActiveAsync(
        int id,
        bool isActive,
        CancellationToken cancellationToken = default)
    {
        var article = await _db.Articles.AsTracking()
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);

        article.IsActive = isActive;
        article.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return new AdminArticleActiveDto(article.Id, article.IsActive);
    }

    public async Task<StagedImageDto> StageImageAsync(
        Stream image,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var stagingId = Guid.NewGuid();
        var basePath = StagedBasePath(stagingId);
        await ProcessUploadAsync(image, fileName, basePath, cancellationToken);
        return new StagedImageDto(stagingId, ImageUrlBuilder.FromBasePath(basePath));
    }

    public async Task<AdminArticleDetailDto> AddImageAsync(
        int id,
        Stream image,
        string fileName,
        string? fillColor,
        CancellationToken cancellationToken = default)
    {
        var article = await _db.Articles.AsTracking()
            .Include(a => a.Images)
            .Include(a => a.Variants)
                .ThenInclude(v => v.VariantImages)
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);

        var fill = NormalizeFillColor(fillColor);
        var basePath = StagedBasePath(Guid.NewGuid());
        await ProcessUploadAsync(image, fileName, basePath, cancellationToken);

        var now = _clock.GetUtcNow().UtcDateTime;
        article.Images.Add(new ArticleImage
        {
            ImgPath = basePath,
            FillColor = fill,
            SortOrder = article.Images.Count == 0 ? 0 : article.Images.Max(i => i.SortOrder) + 1,
            CreatedAt = now,
        });
        article.UpdatedAt = now;
        DeriveImgPath(article);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    public async Task<AdminArticleDetailDto> DeleteImageAsync(
        int id,
        int imageId,
        CancellationToken cancellationToken = default)
    {
        var article = await _db.Articles.AsTracking()
            .Include(a => a.Images)
            .Include(a => a.Variants)
                .ThenInclude(v => v.VariantImages)
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Article was not found.", 404);

        var image = article.Images.FirstOrDefault(i => i.Id == imageId)
            ?? throw new BusinessException(CatalogErrorCodes.ImageNotFound, "Image was not found.", 404);

        DetachImage(article, image);
        article.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
        DeriveImgPath(article);
        await _db.SaveChangesAsync(cancellationToken);
        await DeleteImageFilesAsync([image.ImgPath], cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return await GetAsync(id, cancellationToken);
    }

    // ---------- Images ----------

    private static string StagedBasePath(Guid id) => $"{GalleryFolder}/{id:N}";

    private async Task ProcessUploadAsync(Stream image, string fileName, string basePath, CancellationToken cancellationToken)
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
        ImageRules.EnsureArticleImage(size, _imageOptions);

        await using var upload = new MemoryStream(bytes);
        await _images.ProcessArticleImageAsync(upload, basePath, cancellationToken);
    }

    /// <summary>
    /// Syncs the gallery with the request (null = untouched). Returns a map of stagingId -> new image entity
    /// so variants can reference images that have no id yet.
    /// </summary>
    private Dictionary<Guid, ArticleImage> ApplyImages(
        Article article,
        List<UpsertAdminImageRequest>? requests,
        DateTime now,
        out List<string> removedPaths)
    {
        removedPaths = [];
        var staged = new Dictionary<Guid, ArticleImage>();
        if (requests is null)
        {
            return staged;
        }

        var keepIds = requests.Where(r => r.Id is not null).Select(r => r.Id!.Value).ToHashSet();
        foreach (var image in article.Images.Where(i => !keepIds.Contains(i.Id)).ToList())
        {
            DetachImage(article, image);
            removedPaths.Add(image.ImgPath);
        }

        for (var index = 0; index < requests.Count; index++)
        {
            var req = requests[index];
            var fill = NormalizeFillColor(req.FillColor);
            if (req.Id is int existingId)
            {
                var image = article.Images.FirstOrDefault(i => i.Id == existingId)
                    ?? throw new BusinessException(CatalogErrorCodes.ImageNotFound, "Image was not found.", 404);
                image.SortOrder = index;
                image.FillColor = fill;
                continue;
            }

            var stagingId = req.StagingId!.Value;
            if (staged.ContainsKey(stagingId))
            {
                throw new BusinessException(CatalogErrorCodes.ValidationFailed, "The same staged image was listed twice.", 400);
            }

            var basePath = StagedBasePath(stagingId);
            if (!_storage.Exists($"{basePath}-full.webp"))
            {
                throw new BusinessException(CatalogErrorCodes.ImageNotFound, "Staged image was not found. Upload it again.", 400);
            }

            var entity = new ArticleImage
            {
                ImgPath = basePath,
                FillColor = fill,
                SortOrder = index,
                CreatedAt = now,
            };
            article.Images.Add(entity);
            staged[stagingId] = entity;
        }

        return staged;
    }

    /// <summary>Removes an image from the gallery and clears variants that pointed at it.</summary>
    private void DetachImage(Article article, ArticleImage image)
    {
        foreach (var v in article.Variants)
        {
            var links = v.VariantImages.Where(vi => vi.ImageId == image.Id).ToList();
            foreach (var link in links)
            {
                v.VariantImages.Remove(link);
                _db.ArticleVariantImages.Remove(link);
            }

            if (v.ImageId == image.Id)
            {
                var next = v.VariantImages.OrderBy(vi => vi.SortOrder).ThenBy(vi => vi.ImageId).FirstOrDefault();
                v.ImageId = next?.ImageId;
                v.Image = next?.Image;
            }
        }

        article.Images.Remove(image);
        _db.ArticleImages.Remove(image);
    }

    private async Task DeleteImageFilesAsync(IEnumerable<string> basePaths, CancellationToken cancellationToken)
    {
        foreach (var basePath in basePaths)
        {
            foreach (var suffix in new[] { "thumb", "card", "full" })
            {
                try
                {
                    await _storage.DeleteAsync($"{basePath}-{suffix}.webp", cancellationToken);
                }
                catch (IOException)
                {
                    // Best effort: an orphaned file is harmless.
                }
            }
        }
    }

    private static string? NormalizeFillColor(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        var trimmed = value.Trim();
        if (!HexColor.IsMatch(trimmed))
        {
            throw new BusinessException(CatalogErrorCodes.ValidationFailed, "Fill color must be #RRGGBB.", 400, new { field = "fillColor" });
        }

        return trimmed.ToUpperInvariant();
    }

    private static ArticleImage? ImageOf(Article article, ArticleVariant v)
    {
        var firstLink = v.VariantImages.OrderBy(vi => vi.SortOrder).ThenBy(vi => vi.ImageId).FirstOrDefault();
        if (firstLink is not null)
        {
            return firstLink.Image
                   ?? article.Images.FirstOrDefault(i => i.Id == firstLink.ImageId);
        }

        return v.Image ?? (v.ImageId is int imageId ? article.Images.FirstOrDefault(i => i.Id == imageId) : null);
    }

    /// <summary>Article.ImgPath = default variant's image, else the first gallery image.</summary>
    private static void DeriveImgPath(Article article)
    {
        var defaultVariant = article.Variants.FirstOrDefault(v => v is { IsDefault: true, IsDeleted: false });
        var image = (defaultVariant is null ? null : ImageOf(article, defaultVariant))
                    ?? article.Images.OrderBy(i => i.SortOrder).ThenBy(i => i.Id).FirstOrDefault();
        article.ImgPath = image?.ImgPath;
    }

    // ---------- Variants ----------

    private async Task ApplyVariantsAsync(
        Article article,
        List<UpsertAdminVariantRequest> requests,
        Dictionary<Guid, ArticleImage> staged,
        SelectedOptions selected,
        CancellationToken cancellationToken)
    {
        foreach (var r in requests)
        {
            r.CustomWidth = RoundCm(r.CustomWidth);
            r.CustomHeight = RoundCm(r.CustomHeight);
            r.CustomDepth = RoundCm(r.CustomDepth);
            r.CustomPrice = r.CustomPrice is null ? null : Math.Round(r.CustomPrice.Value, 2);
        }

        var activeReqs = requests.Where(r => !r.Delete).ToList();

        // Rule 1: a variant may only use fabric materials/fabrics/colours selected on the article (null is always fine).
        foreach (var r in activeReqs)
        {
            EnsureAllowed(r.FabricMaterialId, selected.FabricMaterialIds, "fabric material", CatalogErrorCodes.VariantOptionNotAllowed);
            EnsureAllowed(r.FabricId, selected.FabricIds, "fabric", CatalogErrorCodes.VariantOptionNotAllowed);
            EnsureAllowed(r.ColorId, selected.ColorIds, "color", CatalogErrorCodes.VariantOptionNotAllowed);
        }

        // Rule 2 (request part): no two variants in the request share a (fabric material, fabric, colour) combination.
        if (VariantRules.FindDuplicate(activeReqs.Select(r => (r.FabricMaterialId, r.FabricId, r.ColorId))) is not null)
        {
            throw new BusinessException(
                CatalogErrorCodes.VariantAlreadyExists,
                "This variant already exists.",
                400);
        }

        var customSkus = activeReqs
            .Select(r => NormalizeOptional(r.CustomSku))
            .Where(s => s is not null)
            .Select(s => s!)
            .ToList();
        var skuDup = customSkus.GroupBy(s => s, StringComparer.OrdinalIgnoreCase).FirstOrDefault(g => g.Count() > 1);
        if (skuDup is not null)
        {
            throw new BusinessException(
                CatalogErrorCodes.SkuAlreadyExists,
                "Duplicate SKU in the request.",
                400,
                new { sku = skuDup.Key });
        }

        var reservedSkus = new HashSet<string>(
            article.Variants.Where(v => !v.IsDeleted).Select(v => v.Sku).Concat(customSkus),
            StringComparer.OrdinalIgnoreCase);

        var touched = new List<(UpsertAdminVariantRequest Req, ArticleVariant Variant)>();

        foreach (var req in requests)
        {
            if (req.Delete)
            {
                if (req.Id is null)
                {
                    continue;
                }

                var toDelete = article.Variants.FirstOrDefault(v => v.Id == req.Id.Value && !v.IsDeleted)
                    ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Variant was not found.", 404);
                ApplyRowVersion(toDelete, req.RowVersionBase64);
                toDelete.IsDeleted = true;
                toDelete.IsActive = false;
                toDelete.IsDefault = false;
                continue;
            }

            var customSku = NormalizeOptional(req.CustomSku);
            var images = ResolveVariantImages(article, req, staged);

            if (req.Id is int existingId)
            {
                var existing = article.Variants.FirstOrDefault(v => v.Id == existingId && !v.IsDeleted)
                    ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Variant was not found.", 404);
                ApplyRowVersion(existing, req.RowVersionBase64);

                if (customSku is not null)
                {
                    await EnsureSkuUniqueAsync(customSku, existingId, cancellationToken);
                    existing.CustomSku = customSku;
                    existing.Sku = customSku;
                }
                else
                {
                    var hadCustom = existing.CustomSku is not null;
                    existing.CustomSku = null;
                    if (hadCustom || string.IsNullOrWhiteSpace(existing.Sku))
                    {
                        existing.Sku = await GenerateSkuAsync(article, reservedSkus, cancellationToken);
                    }
                }

                existing.Name = NormalizeOptional(req.Name);
                existing.FabricMaterialId = req.FabricMaterialId;
                existing.FabricId = req.FabricId;
                existing.ColorId = req.ColorId;
                existing.CustomPrice = req.CustomPrice;
                existing.CustomWidth = req.CustomWidth;
                existing.CustomHeight = req.CustomHeight;
                existing.CustomDepth = req.CustomDepth;
                existing.IsActive = req.IsActive;
                SetVariantImages(existing, images);
                touched.Add((req, existing));
            }
            else
            {
                if (customSku is not null)
                {
                    await EnsureSkuUniqueAsync(customSku, excludeVariantId: null, cancellationToken);
                }

                var variant = new ArticleVariant
                {
                    Name = NormalizeOptional(req.Name),
                    CustomSku = customSku,
                    Sku = customSku ?? await GenerateSkuAsync(article, reservedSkus, cancellationToken),
                    FabricMaterialId = req.FabricMaterialId,
                    FabricId = req.FabricId,
                    ColorId = req.ColorId,
                    CustomPrice = req.CustomPrice,
                    CustomWidth = req.CustomWidth,
                    CustomHeight = req.CustomHeight,
                    CustomDepth = req.CustomDepth,
                    IsActive = req.IsActive,
                };
                SetVariantImages(variant, images);
                article.Variants.Add(variant);
                touched.Add((req, variant));
            }
        }

        var live = article.Variants.Where(v => !v.IsDeleted).ToList();

        // Rule 3: dropping a fabric material/fabric/colour from the article is rejected while a variant still uses it
        // (variants are never deleted implicitly). Touched variants were already checked by rule 1.
        var touchedVariants = touched.Select(t => t.Variant).ToHashSet();
        foreach (var v in live.Where(v => !touchedVariants.Contains(v)))
        {
            EnsureStillSelected(v, v.FabricMaterialId, selected.FabricMaterialIds, "fabric material");
            EnsureStillSelected(v, v.FabricId, selected.FabricIds, "fabric");
            EnsureStillSelected(v, v.ColorId, selected.ColorIds, "color");
        }

        // Rule 2 (final state): the resulting set of live variants has unique (fabric material, fabric, colour)
        // combinations. This covers variants already in the database and handles re-assignments in one request.
        if (VariantRules.FindDuplicate(live.Select(v => (v.FabricMaterialId, v.FabricId, v.ColorId))) is not null)
        {
            throw new BusinessException(
                CatalogErrorCodes.VariantAlreadyExists,
                "This variant already exists.",
                400);
        }

        ResolveDefaultVariant(article, touched);
    }

    private static void EnsureAllowed(int? id, HashSet<int> allowed, string kind, string code)
    {
        if (id is int value && !allowed.Contains(value))
        {
            throw new BusinessException(
                code,
                $"The variant {kind} must be one of the article's selected {kind}s.",
                400,
                new { kind, id = value });
        }
    }

    private static void EnsureStillSelected(ArticleVariant variant, int? id, HashSet<int> allowed, string kind)
    {
        if (id is int value && !allowed.Contains(value))
        {
            throw new BusinessException(
                CatalogErrorCodes.OptionInUseByVariant,
                $"Cannot remove this {kind} from the article: variant '{variant.Sku}' still uses it. Change or delete the variant first.",
                400,
                new { kind, id = value, variantId = variant.Id, sku = variant.Sku });
        }
    }

    /// <summary>Maps database unique-index violations on variants to friendly business errors.</summary>
    private static BusinessException? TryMapUniqueViolation(DbUpdateException ex)
    {
        var message = ex.InnerException?.Message ?? ex.Message;
        if (message.Contains("UX_ArticleVariants_Combo", StringComparison.OrdinalIgnoreCase))
        {
            return new BusinessException(CatalogErrorCodes.VariantAlreadyExists, "This variant already exists.", 400);
        }

        if (message.Contains("UX_ArticleVariants_Sku", StringComparison.OrdinalIgnoreCase))
        {
            return new BusinessException(CatalogErrorCodes.SkuAlreadyExists, "This SKU is already in use.", 400);
        }

        return null;
    }

    /// <summary>Option ids chosen on the article (already validated to exist).</summary>
    private sealed record SelectedOptions(
        HashSet<int> MaterialIds,
        HashSet<int> FabricMaterialIds,
        HashSet<int> FabricIds,
        HashSet<int> ColorIds);

    private void SetVariantImages(ArticleVariant variant, IReadOnlyList<ArticleImage> images)
    {
        var existing = variant.VariantImages.ToList();
        foreach (var link in existing)
        {
            variant.VariantImages.Remove(link);
            if (link.VariantId != 0)
            {
                _db.ArticleVariantImages.Remove(link);
            }
        }

        for (var i = 0; i < images.Count; i++)
        {
            var image = images[i];
            var link = new ArticleVariantImage { Image = image, SortOrder = i };
            if (image.Id > 0)
            {
                link.ImageId = image.Id;
            }

            variant.VariantImages.Add(link);
        }

        var primary = images.FirstOrDefault();
        variant.Image = primary;
        variant.ImageId = primary is { Id: > 0 } ? primary.Id : null;
    }

    private static IReadOnlyList<ArticleImage> ResolveVariantImages(
        Article article,
        UpsertAdminVariantRequest req,
        Dictionary<Guid, ArticleImage> staged)
    {
        if (req.Images is not null)
        {
            var list = new List<ArticleImage>();
            foreach (var entry in req.Images)
            {
                list.Add(ResolveOneImage(article, entry.Id, entry.StagingId, staged));
            }

            return list;
        }

        if (req.ImageId is int || req.ImageStagingId is Guid)
        {
            return [ResolveOneImage(article, req.ImageId, req.ImageStagingId, staged)];
        }

        return [];
    }

    private static ArticleImage ResolveOneImage(
        Article article,
        int? imageId,
        Guid? stagingId,
        Dictionary<Guid, ArticleImage> staged)
    {
        if (imageId is int id)
        {
            return article.Images.FirstOrDefault(i => i.Id == id)
                   ?? throw new BusinessException(
                       CatalogErrorCodes.ImageNotFound,
                       "The variant image does not belong to this article.",
                       400);
        }

        if (stagingId is Guid sid)
        {
            return staged.TryGetValue(sid, out var image)
                ? image
                : throw new BusinessException(
                    CatalogErrorCodes.ImageNotFound,
                    "The variant's staged image must be listed in the request's Images.",
                    400);
        }

        throw new BusinessException(
            CatalogErrorCodes.ValidationFailed,
            "Each variant image needs an id or a stagingId.",
            400);
    }

    /// <summary>Exactly one non-deleted active variant is the default (none when there are no active variants).</summary>
    private static void ResolveDefaultVariant(
        Article article,
        List<(UpsertAdminVariantRequest Req, ArticleVariant Variant)> touched)
    {
        var live = article.Variants.Where(v => !v.IsDeleted).ToList();
        var flagged = touched.Where(t => t.Req.IsDefault).Select(t => t.Variant).ToList();
        if (flagged.Count > 1)
        {
            throw new BusinessException(
                CatalogErrorCodes.MultipleDefaultVariants,
                "Only one variant can be the default.",
                400);
        }

        ArticleVariant? chosen;
        if (flagged.Count == 1)
        {
            chosen = flagged[0];
            if (!chosen.IsActive)
            {
                throw new BusinessException(
                    CatalogErrorCodes.DefaultVariantRequired,
                    "The default variant must be active.",
                    400);
            }
        }
        else
        {
            chosen = live.FirstOrDefault(v => v.IsDefault && v.IsActive)
                     ?? live.Where(v => v.IsActive).OrderBy(v => v.Id == 0 ? int.MaxValue : v.Id).FirstOrDefault();
        }

        foreach (var v in live)
        {
            v.IsDefault = ReferenceEquals(v, chosen);
        }
    }

    // ---------- Specifications / fabrics ----------

    private void ApplySpecifications(Article article, List<AdminArticleAttributeDto> specifications)
    {
        var existing = article.Attributes.ToList();
        if (existing.Count > 0)
        {
            _db.ArticleAttributes.RemoveRange(existing);
            article.Attributes.Clear();
        }

        foreach (var a in specifications)
        {
            if (string.IsNullOrWhiteSpace(a.Key) || string.IsNullOrWhiteSpace(a.Value))
            {
                continue;
            }

            article.Attributes.Add(new ArticleAttribute
            {
                Key = a.Key.Trim(),
                KeyEn = string.IsNullOrWhiteSpace(a.KeyEn) ? null : a.KeyEn.Trim(),
                Value = a.Value.Trim(),
                ValueEn = string.IsNullOrWhiteSpace(a.ValueEn) ? null : a.ValueEn.Trim(),
            });
        }
    }

    /// <summary>Default dimensions (cm) and price; variants override them with their Custom* values.</summary>
    private static void ApplyDefaults(Article article, UpsertAdminArticleRequest request)
    {
        article.Width = RoundCm(request.Width);
        article.Height = RoundCm(request.Height);
        article.Depth = RoundCm(request.Depth);
        article.Price = Math.Round(request.Price, 2);
    }

    /// <summary>
    /// Syncs the article's selected structure materials, fabric materials, fabrics and colours (join rows)
    /// with the request. Every id must exist; empty lists are fine.
    /// </summary>
    private async Task<SelectedOptions> ApplyOptionsAsync(
        Article article,
        UpsertAdminArticleRequest request,
        CancellationToken cancellationToken)
    {
        var materialIds = request.MaterialIds.Distinct().ToHashSet();
        var fabricMaterialIds = request.FabricMaterialIds.Distinct().ToHashSet();
        var fabricIds = request.FabricIds.Distinct().ToHashSet();
        var colorIds = request.ColorIds.Distinct().ToHashSet();

        if (materialIds.Count > 0)
        {
            var ids = materialIds.ToList();
            var found = await _db.Materials.AsNoTracking().CountAsync(m => ids.Contains(m.Id), cancellationToken);
            if (found != ids.Count)
            {
                throw new BusinessException(CatalogErrorCodes.InvalidMaterial, "One or more materials were not found.", 400);
            }
        }

        if (fabricMaterialIds.Count > 0)
        {
            var ids = fabricMaterialIds.ToList();
            var found = await _db.FabricMaterials.AsNoTracking().CountAsync(m => ids.Contains(m.Id), cancellationToken);
            if (found != ids.Count)
            {
                throw new BusinessException(
                    CatalogErrorCodes.InvalidFabricMaterial,
                    "One or more fabric materials were not found.",
                    400);
            }
        }

        if (fabricIds.Count > 0)
        {
            var ids = fabricIds.ToList();
            var found = await _db.Fabrics.AsNoTracking().CountAsync(f => ids.Contains(f.Id), cancellationToken);
            if (found != ids.Count)
            {
                throw new BusinessException(CatalogErrorCodes.InvalidFabric, "One or more fabrics were not found.", 400);
            }
        }

        if (colorIds.Count > 0)
        {
            var ids = colorIds.ToList();
            var found = await _db.Colors.AsNoTracking().CountAsync(c => ids.Contains(c.Id), cancellationToken);
            if (found != ids.Count)
            {
                throw new BusinessException(CatalogErrorCodes.InvalidColor, "One or more colors were not found.", 400);
            }
        }

        foreach (var row in article.Materials.Where(m => !materialIds.Contains(m.MaterialId)).ToList())
        {
            article.Materials.Remove(row);
            _db.ArticleMaterials.Remove(row);
        }

        var haveMaterials = article.Materials.Select(m => m.MaterialId).ToHashSet();
        foreach (var id in materialIds.Where(id => !haveMaterials.Contains(id)))
        {
            article.Materials.Add(new ArticleMaterial { MaterialId = id });
        }

        foreach (var row in article.FabricMaterials.Where(m => !fabricMaterialIds.Contains(m.FabricMaterialId)).ToList())
        {
            article.FabricMaterials.Remove(row);
            _db.ArticleFabricMaterials.Remove(row);
        }

        var haveFabricMaterials = article.FabricMaterials.Select(m => m.FabricMaterialId).ToHashSet();
        foreach (var id in fabricMaterialIds.Where(id => !haveFabricMaterials.Contains(id)))
        {
            article.FabricMaterials.Add(new ArticleFabricMaterial { FabricMaterialId = id });
        }

        foreach (var row in article.Fabrics.Where(f => !fabricIds.Contains(f.FabricId)).ToList())
        {
            article.Fabrics.Remove(row);
            _db.ArticleFabrics.Remove(row);
        }

        var haveFabrics = article.Fabrics.Select(f => f.FabricId).ToHashSet();
        foreach (var id in fabricIds.Where(id => !haveFabrics.Contains(id)))
        {
            article.Fabrics.Add(new ArticleFabric { FabricId = id });
        }

        foreach (var row in article.Colors.Where(c => !colorIds.Contains(c.ColorId)).ToList())
        {
            article.Colors.Remove(row);
            _db.ArticleColors.Remove(row);
        }

        var haveColors = article.Colors.Select(c => c.ColorId).ToHashSet();
        foreach (var id in colorIds.Where(id => !haveColors.Contains(id)))
        {
            article.Colors.Add(new ArticleColor { ColorId = id });
        }

        return new SelectedOptions(materialIds, fabricMaterialIds, fabricIds, colorIds);
    }

    // ---------- Validation helpers ----------

    private async Task EnsureCategoryExistsAsync(int categoryId, CancellationToken cancellationToken)
    {
        var exists = await _db.Categories.AsNoTracking().AnyAsync(c => c.Id == categoryId, cancellationToken);
        if (!exists)
        {
            throw new BusinessException(CatalogErrorCodes.NotFound, "Category was not found.", 404);
        }
    }

    /// <summary>Article names must be unique within the same category (non-deleted articles).</summary>
    private async Task EnsureUniqueNameAsync(
        UpsertAdminArticleRequest request,
        int? excludeId,
        CancellationToken cancellationToken)
    {
        var name = request.Name.Trim();
        var categoryId = request.CategoryId;
        if (await _db.Articles.AsNoTracking().AnyAsync(
                a => !a.IsDeleted && a.CategoryId == categoryId && a.Name == name
                     && (!excludeId.HasValue || a.Id != excludeId.Value),
                cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "An article with this name already exists in this category.",
                400,
                new { field = "name" });
        }

        var nameEn = NormalizeOptional(request.NameEn);
        if (nameEn is not null && await _db.Articles.AsNoTracking().AnyAsync(
                a => !a.IsDeleted && a.CategoryId == categoryId && a.NameEn == nameEn
                     && (!excludeId.HasValue || a.Id != excludeId.Value),
                cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "An article with this English name already exists in this category.",
                400,
                new { field = "nameEn" });
        }
    }

    private async Task EnsureSkuUniqueAsync(string sku, int? excludeVariantId, CancellationToken cancellationToken)
    {
        var exists = await _db.ArticleVariants.AsNoTracking()
            .AnyAsync(
                v => !v.IsDeleted
                     && v.Sku == sku
                     && (!excludeVariantId.HasValue || v.Id != excludeVariantId.Value),
                cancellationToken);
        if (exists)
        {
            throw new BusinessException(
                CatalogErrorCodes.SkuAlreadyExists,
                "This SKU is already in use.",
                400,
                new { sku });
        }
    }

    /// <summary>Generates "{PREFIX}-{NNN}" where PREFIX comes from the slug (latin letters/digits, max 8).</summary>
    private async Task<string> GenerateSkuAsync(Article article, HashSet<string> reserved, CancellationToken cancellationToken)
    {
        var prefix = SkuPrefix(article.Slug);
        var n = article.Variants.Count(v => !v.IsDeleted) + 1;
        while (true)
        {
            var candidate = $"{prefix}-{n:D3}";
            if (!reserved.Contains(candidate)
                && !await _db.ArticleVariants.AsNoTracking()
                    .AnyAsync(v => !v.IsDeleted && v.Sku == candidate, cancellationToken))
            {
                reserved.Add(candidate);
                return candidate;
            }

            n++;
        }
    }

    private static string SkuPrefix(string slug)
    {
        var sb = new StringBuilder();
        foreach (var c in slug)
        {
            if (c is >= 'a' and <= 'z' or >= 'A' and <= 'Z' or >= '0' and <= '9')
            {
                sb.Append(char.ToUpperInvariant(c));
                if (sb.Length == 8)
                {
                    break;
                }
            }
        }

        return sb.Length == 0 ? "ART" : sb.ToString();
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
            if (allowReuse)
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

    // ---------- Mapping ----------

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
            article.Images
                .OrderBy(i => i.SortOrder).ThenBy(i => i.Id)
                .Select(i => new AdminArticleImageDto(
                    i.Id, i.SortOrder, i.ImgPath, i.FillColor, ImageUrlBuilder.FromBasePath(i.ImgPath)))
                .ToList(),
            article.Attributes.Select(a => new AdminArticleAttributeDto(a.Key, a.KeyEn, a.Value, a.ValueEn)).ToList(),
            article.Width,
            article.Height,
            article.Depth,
            article.Price,
            article.Materials.Select(m => m.MaterialId).OrderBy(id => id).ToList(),
            article.FabricMaterials.Select(m => m.FabricMaterialId).OrderBy(id => id).ToList(),
            article.Fabrics.Select(f => f.FabricId).OrderBy(id => id).ToList(),
            article.Colors.Select(c => c.ColorId).OrderBy(id => id).ToList(),
            article.Variants
                .Where(v => !v.IsDeleted)
                .OrderBy(v => v.Id)
                .Select(v =>
                {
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
                    var image = primaryId > 0 ? article.Images.FirstOrDefault(i => i.Id == primaryId) : null;
                    return new AdminVariantDto(
                        v.Id,
                        v.Name,
                        v.Sku,
                        v.CustomSku,
                        v.FabricMaterialId,
                        v.FabricId,
                        v.ColorId,
                        v.CustomPrice,
                        v.CustomWidth,
                        v.CustomHeight,
                        v.CustomDepth,
                        VariantRules.EffectivePrice(v.CustomPrice, article.Price),
                        VariantRules.EffectiveDimension(v.CustomWidth, article.Width),
                        VariantRules.EffectiveDimension(v.CustomHeight, article.Height),
                        VariantRules.EffectiveDimension(v.CustomDepth, article.Depth),
                        v.IsActive,
                        v.IsDefault,
                        primaryId > 0 ? primaryId : null,
                        imageIds,
                        image is null ? null : ImageUrlBuilder.FromBasePath(image.ImgPath),
                        v.IsDeleted,
                        v.RowVersion.Length == 0 ? null : Convert.ToBase64String(v.RowVersion));
                })
                .ToList(),
            article.CreatedAt,
            article.UpdatedAt);
    }

    private static decimal? RoundCm(decimal? value) => value is null ? null : Math.Round(value.Value, 2);

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

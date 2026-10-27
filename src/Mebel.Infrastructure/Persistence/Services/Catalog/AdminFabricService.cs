using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminFabricService : IAdminFabricService
{
    private const string FabricFolder = "fabrics";

    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;
    private readonly IImageProcessor _images;
    private readonly IFileStorage _storage;
    private readonly ImageOptions _imageOptions;

    public AdminFabricService(
        AppDbContext db,
        IMemoryCache cache,
        IImageProcessor images,
        IFileStorage storage,
        IOptions<ImageOptions> imageOptions)
    {
        _db = db;
        _cache = cache;
        _images = images;
        _storage = storage;
        _imageOptions = imageOptions.Value;
    }

    public async Task<IReadOnlyList<AdminFabricDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.Fabrics.AsNoTracking()
            .OrderBy(f => f.SortOrder).ThenBy(f => f.Id)
            .ToListAsync(cancellationToken);
        var usedIds = await UsedFabricIdsAsync(cancellationToken);
        return rows.Select(f => Map(f, usedIds.Contains(f.Id))).ToList();
    }

    public async Task<AdminFabricDto> CreateAsync(UpsertAdminFabricRequest request, CancellationToken cancellationToken = default)
    {
        await EnsureUniqueNameAsync(request, excludeId: null, cancellationToken);
        var entity = new Fabric
        {
            NameMk = request.NameMk.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            HexCode = NormalizeHex(request.HexCode),
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
            ImgPath = request.ImageStagingId is Guid sid ? ResolveStagedPath(sid) : null,
        };

        _db.Fabrics.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return Map(entity, inUse: false);
    }

    public async Task<AdminFabricDto> UpdateAsync(int id, UpsertAdminFabricRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Fabrics.AsTracking().FirstOrDefaultAsync(f => f.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Fabric was not found.", 404);
        await EnsureUniqueNameAsync(request, id, cancellationToken);
        entity.NameMk = request.NameMk.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.HexCode = NormalizeHex(request.HexCode);
        entity.SortOrder = request.SortOrder;
        entity.IsActive = request.IsActive;

        string? removedPath = null;
        if (request.ImageStagingId is Guid stagingId)
        {
            removedPath = entity.ImgPath;
            entity.ImgPath = ResolveStagedPath(stagingId);
        }
        else if (request.RemoveImage)
        {
            removedPath = entity.ImgPath;
            entity.ImgPath = null;
        }

        await _db.SaveChangesAsync(cancellationToken);
        if (removedPath is not null && removedPath != entity.ImgPath)
        {
            await DeleteFabricFileAsync(removedPath, cancellationToken);
        }

        CatalogCacheInvalidator.InvalidateShop(_cache);
        var used = await UsedFabricIdsAsync(cancellationToken);
        return Map(entity, used.Contains(entity.Id));
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Fabrics.AsTracking().FirstOrDefaultAsync(f => f.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Fabric was not found.", 404);
        var inUse = await _db.ArticleVariants.AsNoTracking().AnyAsync(v => v.FabricId == id, cancellationToken)
            || await _db.ArticleFabrics.AsNoTracking().AnyAsync(f => f.FabricId == id, cancellationToken);
        if (inUse)
        {
            throw new BusinessException(
                CatalogErrorCodes.OptionInUse,
                "This fabric is used by an article or variant. Deactivate it instead.",
                400);
        }

        var path = entity.ImgPath;
        _db.Fabrics.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        if (path is not null)
        {
            await DeleteFabricFileAsync(path, cancellationToken);
        }

        CatalogCacheInvalidator.InvalidateShop(_cache);
    }

    public async Task<bool> NameExistsAsync(string nameMk, int? excludeId, CancellationToken cancellationToken = default)
    {
        var name = nameMk.Trim();
        return await _db.Fabrics.AsNoTracking()
            .AnyAsync(f => f.NameMk == name && (!excludeId.HasValue || f.Id != excludeId.Value), cancellationToken);
    }

    public async Task<StagedFabricImageDto> StageImageAsync(
        Stream image,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var stagingId = Guid.NewGuid();
        var relative = StagedPath(stagingId);
        await ProcessUploadAsync(image, fileName, relative, cancellationToken);
        return new StagedFabricImageDto(stagingId, MediaUrl(relative)!);
    }

    public async Task<AdminFabricDto> SetImageAsync(
        int id,
        Stream image,
        string fileName,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.Fabrics.AsTracking().FirstOrDefaultAsync(f => f.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Fabric was not found.", 404);

        var relative = $"{FabricFolder}/fabric-{id}-{Guid.NewGuid():N}.webp";
        await ProcessUploadAsync(image, fileName, relative, cancellationToken);
        var old = entity.ImgPath;
        entity.ImgPath = relative;
        await _db.SaveChangesAsync(cancellationToken);
        if (old is not null)
        {
            await DeleteFabricFileAsync(old, cancellationToken);
        }

        CatalogCacheInvalidator.InvalidateShop(_cache);
        var used = await UsedFabricIdsAsync(cancellationToken);
        return Map(entity, used.Contains(entity.Id));
    }

    public async Task<AdminFabricDto> RemoveImageAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Fabrics.AsTracking().FirstOrDefaultAsync(f => f.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Fabric was not found.", 404);
        var old = entity.ImgPath;
        entity.ImgPath = null;
        await _db.SaveChangesAsync(cancellationToken);
        if (old is not null)
        {
            await DeleteFabricFileAsync(old, cancellationToken);
        }

        CatalogCacheInvalidator.InvalidateShop(_cache);
        var used = await UsedFabricIdsAsync(cancellationToken);
        return Map(entity, used.Contains(entity.Id));
    }

    private string ResolveStagedPath(Guid stagingId)
    {
        var path = StagedPath(stagingId);
        if (!_storage.Exists(path))
        {
            throw new BusinessException(CatalogErrorCodes.ImageNotFound, "Staged fabric image was not found. Upload it again.", 400);
        }

        return path;
    }

    private async Task ProcessUploadAsync(Stream image, string fileName, string relativePath, CancellationToken cancellationToken)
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

        _ = await _images.ReadDimensionsAsync(bytes, cancellationToken);
        await using var upload = new MemoryStream(bytes);
        await _images.ProcessFabricImageAsync(upload, relativePath, cancellationToken);
    }

    private async Task DeleteFabricFileAsync(string relativePath, CancellationToken cancellationToken)
    {
        try
        {
            await _storage.DeleteAsync(relativePath, cancellationToken);
        }
        catch (IOException)
        {
            // Best effort.
        }
    }

    private static string StagedPath(Guid stagingId) => $"{FabricFolder}/staging/{stagingId:N}.webp";

    private async Task EnsureUniqueNameAsync(UpsertAdminFabricRequest request, int? excludeId, CancellationToken cancellationToken)
    {
        var name = request.NameMk.Trim();
        if (await _db.Fabrics.AsNoTracking()
                .AnyAsync(f => f.NameMk == name && (!excludeId.HasValue || f.Id != excludeId.Value), cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A fabric with this Macedonian name already exists.",
                400,
                new { field = "nameMk" });
        }

        var nameEn = NormalizeOptional(request.NameEn);
        if (nameEn is not null
            && await _db.Fabrics.AsNoTracking()
                .AnyAsync(f => f.NameEn == nameEn && (!excludeId.HasValue || f.Id != excludeId.Value), cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A fabric with this English name already exists.",
                400,
                new { field = "nameEn" });
        }
    }

    private async Task<HashSet<int>> UsedFabricIdsAsync(CancellationToken cancellationToken)
    {
        var variantIds = await _db.ArticleVariants.AsNoTracking()
            .Where(v => v.FabricId != null)
            .Select(v => v.FabricId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);
        var articleIds = await _db.ArticleFabrics.AsNoTracking()
            .Select(f => f.FabricId)
            .Distinct()
            .ToListAsync(cancellationToken);
        return variantIds.Concat(articleIds).ToHashSet();
    }

    private static AdminFabricDto Map(Fabric f, bool inUse)
        => new(f.Id, f.NameMk, f.NameEn, f.HexCode, f.ImgPath, MediaUrl(f.ImgPath), f.SortOrder, f.IsActive, inUse);

    private static string? MediaUrl(string? imgPath)
        => string.IsNullOrWhiteSpace(imgPath) ? null : $"/media/{imgPath.Trim().TrimStart('/').Replace('\\', '/')}";

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string? NormalizeHex(string? hex)
        => string.IsNullOrWhiteSpace(hex) ? null : hex.Trim().ToUpperInvariant();
}

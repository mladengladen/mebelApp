using Mebel.Application.Common.Exceptions;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminFabricMaterialService : IAdminFabricMaterialService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;

    public AdminFabricMaterialService(AppDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    public async Task<IReadOnlyList<AdminFabricMaterialDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.FabricMaterials.AsNoTracking()
            .OrderBy(m => m.SortOrder).ThenBy(m => m.Id)
            .ToListAsync(cancellationToken);
        var usedIds = await UsedFabricMaterialIdsAsync(cancellationToken);
        return rows.Select(m => Map(m, usedIds.Contains(m.Id))).ToList();
    }

    public async Task<AdminFabricMaterialDto> CreateAsync(
        UpsertAdminFabricMaterialRequest request,
        CancellationToken cancellationToken = default)
    {
        await EnsureUniqueNameAsync(request, excludeId: null, cancellationToken);
        var entity = new FabricMaterial
        {
            NameMk = request.NameMk.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
        };
        _db.FabricMaterials.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return Map(entity, inUse: false);
    }

    public async Task<AdminFabricMaterialDto> UpdateAsync(
        int id,
        UpsertAdminFabricMaterialRequest request,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.FabricMaterials.AsTracking().FirstOrDefaultAsync(m => m.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Fabric material was not found.", 404);
        await EnsureUniqueNameAsync(request, id, cancellationToken);
        entity.NameMk = request.NameMk.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.SortOrder = request.SortOrder;
        entity.IsActive = request.IsActive;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        var used = await UsedFabricMaterialIdsAsync(cancellationToken);
        return Map(entity, used.Contains(entity.Id));
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.FabricMaterials.AsTracking().FirstOrDefaultAsync(m => m.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Fabric material was not found.", 404);
        var inUse = await _db.ArticleVariants.AsNoTracking().AnyAsync(v => v.FabricMaterialId == id, cancellationToken)
            || await _db.ArticleFabricMaterials.AsNoTracking().AnyAsync(m => m.FabricMaterialId == id, cancellationToken);
        if (inUse)
        {
            throw new BusinessException(
                CatalogErrorCodes.OptionInUse,
                "This fabric material is used by an article or variant. Deactivate it instead.",
                400);
        }

        _db.FabricMaterials.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
    }

    public async Task<bool> NameExistsAsync(string nameMk, int? excludeId, CancellationToken cancellationToken = default)
    {
        var name = nameMk.Trim();
        return await _db.FabricMaterials.AsNoTracking()
            .AnyAsync(m => m.NameMk == name && (!excludeId.HasValue || m.Id != excludeId.Value), cancellationToken);
    }

    private async Task EnsureUniqueNameAsync(
        UpsertAdminFabricMaterialRequest request,
        int? excludeId,
        CancellationToken cancellationToken)
    {
        var name = request.NameMk.Trim();
        if (await _db.FabricMaterials.AsNoTracking()
                .AnyAsync(m => m.NameMk == name && (!excludeId.HasValue || m.Id != excludeId.Value), cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A fabric material with this Macedonian name already exists.",
                400,
                new { field = "nameMk" });
        }

        var nameEn = NormalizeOptional(request.NameEn);
        if (nameEn is not null
            && await _db.FabricMaterials.AsNoTracking()
                .AnyAsync(m => m.NameEn == nameEn && (!excludeId.HasValue || m.Id != excludeId.Value), cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A fabric material with this English name already exists.",
                400,
                new { field = "nameEn" });
        }
    }

    private async Task<HashSet<int>> UsedFabricMaterialIdsAsync(CancellationToken cancellationToken)
    {
        var variantIds = await _db.ArticleVariants.AsNoTracking()
            .Where(v => v.FabricMaterialId != null)
            .Select(v => v.FabricMaterialId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);
        var articleIds = await _db.ArticleFabricMaterials.AsNoTracking()
            .Select(m => m.FabricMaterialId)
            .Distinct()
            .ToListAsync(cancellationToken);
        return variantIds.Concat(articleIds).ToHashSet();
    }

    private static AdminFabricMaterialDto Map(FabricMaterial m, bool inUse)
        => new(m.Id, m.NameMk, m.NameEn, m.SortOrder, m.IsActive, inUse);

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

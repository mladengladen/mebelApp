using Mebel.Application.Common.Exceptions;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminMaterialService : IAdminMaterialService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;

    public AdminMaterialService(AppDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    public async Task<IReadOnlyList<AdminMaterialDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.Materials.AsNoTracking()
            .OrderBy(m => m.SortOrder).ThenBy(m => m.Id)
            .ToListAsync(cancellationToken);
        var usedIds = await UsedMaterialIdsAsync(cancellationToken);
        return rows.Select(m => Map(m, usedIds.Contains(m.Id))).ToList();
    }

    public async Task<AdminMaterialDto> CreateAsync(UpsertAdminMaterialRequest request, CancellationToken cancellationToken = default)
    {
        await EnsureUniqueNameAsync(request, excludeId: null, cancellationToken);
        var entity = new Material
        {
            NameMk = request.NameMk.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
        };
        _db.Materials.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return Map(entity, inUse: false);
    }

    public async Task<AdminMaterialDto> UpdateAsync(int id, UpsertAdminMaterialRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Materials.AsTracking().FirstOrDefaultAsync(m => m.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Material was not found.", 404);
        await EnsureUniqueNameAsync(request, id, cancellationToken);
        entity.NameMk = request.NameMk.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.SortOrder = request.SortOrder;
        entity.IsActive = request.IsActive;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        var used = await UsedMaterialIdsAsync(cancellationToken);
        return Map(entity, used.Contains(entity.Id));
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Materials.AsTracking().FirstOrDefaultAsync(m => m.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Material was not found.", 404);
        var inUse = await _db.ArticleMaterials.AsNoTracking().AnyAsync(m => m.MaterialId == id, cancellationToken);
        if (inUse)
        {
            throw new BusinessException(
                CatalogErrorCodes.OptionInUse,
                "This material is used by an article. Deactivate it instead.",
                400);
        }

        _db.Materials.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
    }

    public async Task<bool> NameExistsAsync(string nameMk, int? excludeId, CancellationToken cancellationToken = default)
    {
        var name = nameMk.Trim();
        return await _db.Materials.AsNoTracking()
            .AnyAsync(m => m.NameMk == name && (!excludeId.HasValue || m.Id != excludeId.Value), cancellationToken);
    }

    private async Task EnsureUniqueNameAsync(UpsertAdminMaterialRequest request, int? excludeId, CancellationToken cancellationToken)
    {
        var name = request.NameMk.Trim();
        if (await _db.Materials.AsNoTracking()
                .AnyAsync(m => m.NameMk == name && (!excludeId.HasValue || m.Id != excludeId.Value), cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A material with this Macedonian name already exists.",
                400,
                new { field = "nameMk" });
        }

        var nameEn = NormalizeOptional(request.NameEn);
        if (nameEn is not null
            && await _db.Materials.AsNoTracking()
                .AnyAsync(m => m.NameEn == nameEn && (!excludeId.HasValue || m.Id != excludeId.Value), cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A material with this English name already exists.",
                400,
                new { field = "nameEn" });
        }
    }

    private async Task<HashSet<int>> UsedMaterialIdsAsync(CancellationToken cancellationToken)
    {
        var ids = await _db.ArticleMaterials.AsNoTracking()
            .Select(m => m.MaterialId)
            .Distinct()
            .ToListAsync(cancellationToken);
        return ids.ToHashSet();
    }

    private static AdminMaterialDto Map(Material m, bool inUse)
        => new(m.Id, m.NameMk, m.NameEn, m.SortOrder, m.IsActive, inUse);

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

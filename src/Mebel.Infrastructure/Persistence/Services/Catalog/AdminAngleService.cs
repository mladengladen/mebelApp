using Mebel.Application.Common.Exceptions;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminAngleService : IAdminAngleService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;

    public AdminAngleService(AppDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    public async Task<IReadOnlyList<AdminOptionDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.Angles.AsNoTracking()
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);
        var usedIds = await UsedIdsAsync(cancellationToken);
        return rows.Select(c => Map(c, usedIds.Contains(c.Id))).ToList();
    }

    public async Task<AdminOptionDto> CreateAsync(UpsertAdminOptionRequest request, CancellationToken cancellationToken = default)
    {
        await EnsureUniqueNameAsync(request.NameMk, null, cancellationToken);
        var entity = new Angle
        {
            NameMk = request.NameMk.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
        };
        _db.Angles.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return Map(entity, false);
    }

    public async Task<AdminOptionDto> UpdateAsync(int id, UpsertAdminOptionRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Angles.AsTracking().FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Angle was not found.", 404);
        await EnsureUniqueNameAsync(request.NameMk, id, cancellationToken);
        entity.NameMk = request.NameMk.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.SortOrder = request.SortOrder;
        entity.IsActive = request.IsActive;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        var used = await UsedIdsAsync(cancellationToken);
        return Map(entity, used.Contains(entity.Id));
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Angles.AsTracking().FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Angle was not found.", 404);
        if (await _db.ArticleVariants.AsNoTracking().AnyAsync(v => v.AngleId == id, cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.OptionInUse,
                "This angle is used by a variant. Deactivate it instead.",
                400);
        }

        _db.Angles.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
    }

    private async Task EnsureUniqueNameAsync(string nameMk, int? excludeId, CancellationToken cancellationToken)
    {
        var name = nameMk.Trim();
        var exists = await _db.Angles.AsNoTracking()
            .AnyAsync(c => c.NameMk == name && (!excludeId.HasValue || c.Id != excludeId.Value), cancellationToken);
        if (exists)
        {
            throw new BusinessException(CatalogErrorCodes.NameAlreadyExists, "An angle with this Macedonian name already exists.", 400);
        }
    }

    private async Task<HashSet<int>> UsedIdsAsync(CancellationToken cancellationToken)
    {
        var ids = await _db.ArticleVariants.AsNoTracking()
            .Where(v => v.AngleId != null)
            .Select(v => v.AngleId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);
        return ids.ToHashSet();
    }

    private static AdminOptionDto Map(Angle c, bool inUse)
        => new(c.Id, c.NameMk, c.NameEn, null, c.SortOrder, c.IsActive, inUse);

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}

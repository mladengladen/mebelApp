using Mebel.Application.Common.Exceptions;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Admin;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public sealed class AdminColorService : IAdminColorService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;

    public AdminColorService(AppDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    public async Task<IReadOnlyList<AdminOptionDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.Colors.AsNoTracking()
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);
        var usedIds = await UsedColorIdsAsync(cancellationToken);
        return rows.Select(c => Map(c, usedIds.Contains(c.Id))).ToList();
    }

    public async Task<AdminOptionDto> CreateAsync(UpsertAdminOptionRequest request, CancellationToken cancellationToken = default)
    {
        await EnsureUniqueNameAsync(request, excludeId: null, cancellationToken);
        var entity = new Color
        {
            NameMk = request.NameMk.Trim(),
            NameEn = NormalizeOptional(request.NameEn),
            HexCode = NormalizeHex(request.HexCode),
            SortOrder = request.SortOrder,
            IsActive = request.IsActive,
        };
        _db.Colors.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        return Map(entity, inUse: false);
    }

    public async Task<AdminOptionDto> UpdateAsync(int id, UpsertAdminOptionRequest request, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Colors.AsTracking().FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Color was not found.", 404);
        await EnsureUniqueNameAsync(request, id, cancellationToken);
        entity.NameMk = request.NameMk.Trim();
        entity.NameEn = NormalizeOptional(request.NameEn);
        entity.HexCode = NormalizeHex(request.HexCode);
        entity.SortOrder = request.SortOrder;
        entity.IsActive = request.IsActive;
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
        var used = await UsedColorIdsAsync(cancellationToken);
        return Map(entity, used.Contains(entity.Id));
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Colors.AsTracking().FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new BusinessException(CatalogErrorCodes.NotFound, "Color was not found.", 404);
        var inUse = await _db.ArticleVariants.AsNoTracking().AnyAsync(v => v.ColorId == id, cancellationToken)
            || await _db.ArticleColors.AsNoTracking().AnyAsync(c => c.ColorId == id, cancellationToken);
        if (inUse)
        {
            throw new BusinessException(
                CatalogErrorCodes.OptionInUse,
                "This color is used by an article or variant. Deactivate it instead.",
                400);
        }

        _db.Colors.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
        CatalogCacheInvalidator.InvalidateShop(_cache);
    }

    private async Task EnsureUniqueNameAsync(UpsertAdminOptionRequest request, int? excludeId, CancellationToken cancellationToken)
    {
        var name = request.NameMk.Trim();
        if (await _db.Colors.AsNoTracking()
                .AnyAsync(c => c.NameMk == name && (!excludeId.HasValue || c.Id != excludeId.Value), cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A color with this Macedonian name already exists.",
                400,
                new { field = "nameMk" });
        }

        var nameEn = NormalizeOptional(request.NameEn);
        if (nameEn is not null
            && await _db.Colors.AsNoTracking()
                .AnyAsync(c => c.NameEn == nameEn && (!excludeId.HasValue || c.Id != excludeId.Value), cancellationToken))
        {
            throw new BusinessException(
                CatalogErrorCodes.NameAlreadyExists,
                "A color with this English name already exists.",
                400,
                new { field = "nameEn" });
        }
    }

    private async Task<HashSet<int>> UsedColorIdsAsync(CancellationToken cancellationToken)
    {
        var ids = await _db.ArticleVariants.AsNoTracking()
            .Where(v => v.ColorId != null)
            .Select(v => v.ColorId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);
        var articleIds = await _db.ArticleColors.AsNoTracking()
            .Select(c => c.ColorId)
            .Distinct()
            .ToListAsync(cancellationToken);
        return ids.Concat(articleIds).ToHashSet();
    }

    private static AdminOptionDto Map(Color c, bool inUse)
        => new(c.Id, c.NameMk, c.NameEn, c.HexCode, c.SortOrder, c.IsActive, inUse);

    private static string? NormalizeOptional(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string? NormalizeHex(string? hex)
        => string.IsNullOrWhiteSpace(hex) ? null : hex.Trim().ToUpperInvariant();
}

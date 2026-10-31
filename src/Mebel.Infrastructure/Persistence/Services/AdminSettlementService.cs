using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Features.Settlements;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Infrastructure.Persistence.Services;

public sealed class AdminSettlementService : IAdminSettlementService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;

    public AdminSettlementService(AppDbContext db, IMemoryCache cache)
    {
        _db = db;
        _cache = cache;
    }

    public async Task<AdminSettlementListResponse> ListAsync(
        string? search = null,
        bool? isActive = null,
        CancellationToken cancellationToken = default)
    {
        var q = _db.Settlements.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            q = q.Where(s =>
                s.Name.Contains(term)
                || (s.Municipality != null && s.Municipality.Contains(term)));
        }

        var allCount = await q.CountAsync(cancellationToken);
        var activeCount = await q.CountAsync(s => s.IsActive, cancellationToken);
        var inactiveCount = allCount - activeCount;

        if (isActive is bool active)
        {
            q = q.Where(s => s.IsActive == active);
        }

        var items = await q
            .OrderBy(s => s.Name)
            .ThenBy(s => s.Municipality)
            .Select(s => new AdminSettlementDto(s.Id, s.Name, s.Municipality, s.IsActive, s.DeliveryFee))
            .ToListAsync(cancellationToken);

        return new AdminSettlementListResponse(items, allCount, activeCount, inactiveCount);
    }

    public async Task<AdminSettlementDto> CreateAsync(
        CreateAdminSettlementRequest request,
        CancellationToken cancellationToken = default)
    {
        var name = request.Name.Trim();
        var municipality = string.IsNullOrWhiteSpace(request.Municipality)
            ? null
            : request.Municipality.Trim();

        var duplicate = await _db.Settlements.AsNoTracking().AnyAsync(
            s => s.Name == name && s.Municipality == municipality,
            cancellationToken);
        if (duplicate)
        {
            throw new BusinessException(
                "NameAlreadyExists",
                "A settlement with that name and area already exists.",
                409);
        }

        var entity = new Settlement
        {
            Name = name,
            Municipality = municipality,
            IsActive = request.IsActive,
            DeliveryFee = ParseOptionalFee(request.DeliveryFee),
        };

        _db.Settlements.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);
        _cache.Remove(SettlementsCacheKeys.ActiveList);

        return new AdminSettlementDto(entity.Id, entity.Name, entity.Municipality, entity.IsActive, entity.DeliveryFee);
    }

    public async Task<AdminSettlementDto> UpdateAsync(
        int id,
        UpdateAdminSettlementRequest request,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.Settlements.AsTracking().FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
            ?? throw new BusinessException("SettlementNotFound", "Settlement was not found.", 404);

        if (request.Name is not null)
        {
            var name = request.Name.Trim();
            var municipality = string.IsNullOrWhiteSpace(request.Municipality)
                ? null
                : request.Municipality.Trim();

            var duplicate = await _db.Settlements.AsNoTracking().AnyAsync(
                s => s.Id != id && s.Name == name && s.Municipality == municipality,
                cancellationToken);
            if (duplicate)
            {
                throw new BusinessException(
                    "NameAlreadyExists",
                    "A settlement with that name and area already exists.",
                    409);
            }

            entity.Name = name;
            entity.Municipality = municipality;
        }

        entity.IsActive = request.IsActive;
        entity.DeliveryFee = ParseOptionalFee(request.DeliveryFee);

        await _db.SaveChangesAsync(cancellationToken);
        _cache.Remove(SettlementsCacheKeys.ActiveList);

        return new AdminSettlementDto(entity.Id, entity.Name, entity.Municipality, entity.IsActive, entity.DeliveryFee);
    }

    private static decimal? ParseOptionalFee(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return null;
        }

        return decimal.Parse(raw.Trim());
    }
}

using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Features.Settlements;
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

    public async Task<IReadOnlyList<AdminSettlementDto>> ListAsync(CancellationToken cancellationToken = default)
    {
        return await _db.Settlements.AsNoTracking()
            .OrderBy(s => s.Name)
            .ThenBy(s => s.Municipality)
            .Select(s => new AdminSettlementDto(s.Id, s.Name, s.Municipality, s.IsActive, s.DeliveryFee))
            .ToListAsync(cancellationToken);
    }

    public async Task<AdminSettlementDto> UpdateAsync(
        int id,
        UpdateAdminSettlementRequest request,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.Settlements.AsTracking().FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
            ?? throw new BusinessException("SettlementNotFound", "Settlement was not found.", 404);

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

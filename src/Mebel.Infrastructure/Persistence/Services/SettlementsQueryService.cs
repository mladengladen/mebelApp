using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Settlements;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services;

public sealed class SettlementsQueryService : ISettlementsQueryService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;
    private readonly CacheOptions _cacheOptions;

    public SettlementsQueryService(AppDbContext db, IMemoryCache cache, IOptions<CacheOptions> cacheOptions)
    {
        _db = db;
        _cache = cache;
        _cacheOptions = cacheOptions.Value;
    }

    public async Task<IReadOnlyList<SettlementListItem>> ListActiveAsync(CancellationToken cancellationToken = default)
    {
        return (await _cache.GetOrCreateAsync(SettlementsCacheKeys.ActiveList, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(_cacheOptions.SettlementsMinutes);
            return await _db.Settlements.AsNoTracking()
                .Where(s => s.IsActive)
                .OrderBy(s => s.Name)
                .Select(s => new SettlementListItem(s.Id, s.Name, s.Municipality))
                .ToListAsync(cancellationToken);
        }))!;
    }
}

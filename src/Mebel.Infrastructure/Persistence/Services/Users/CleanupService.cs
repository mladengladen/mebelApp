using Mebel.Application.Features.Users;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Services.Users;

public sealed class CleanupService : ICleanupService
{
    private readonly AppDbContext _db;
    private readonly TimeProvider _clock;

    public CleanupService(AppDbContext db, TimeProvider clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task CleanupExpiredAsync(CancellationToken cancellationToken = default)
    {
        var now = _clock.GetUtcNow().UtcDateTime;

        var expiredSessions = await _db.GuestSessions.AsTracking()
            .Where(s => s.ExpiresAt < now)
            .ToListAsync(cancellationToken);

        if (expiredSessions.Count > 0)
        {
            var sessionIds = expiredSessions.Select(s => s.Id).ToList();
            var linkedOrders = await _db.Orders.AsTracking()
                .Where(o => o.GuestSessionId != null && sessionIds.Contains(o.GuestSessionId.Value))
                .ToListAsync(cancellationToken);

            foreach (var order in linkedOrders)
            {
                order.GuestSessionId = null;
            }

            _db.GuestSessions.RemoveRange(expiredSessions);
        }

        var expiredTokens = await _db.UserTokens.AsTracking()
            .Where(t => t.ExpiresAt < now)
            .ToListAsync(cancellationToken);
        if (expiredTokens.Count > 0)
        {
            _db.UserTokens.RemoveRange(expiredTokens);
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}

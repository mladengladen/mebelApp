using Mebel.Application.Common.Constants;
using Mebel.Application.Features.GuestSessions;
using Mebel.Application.Features.Orders;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Services.Orders;

public sealed class OrderQueryService : IOrderQueryService
{
    private readonly AppDbContext _db;
    private readonly IGuestSessionService _guestSessions;
    private readonly TimeProvider _clock;

    public OrderQueryService(AppDbContext db, IGuestSessionService guestSessions, TimeProvider clock)
    {
        _db = db;
        _guestSessions = guestSessions;
        _clock = clock;
    }

    public async Task<IReadOnlyList<OrderListItemDto>> ListMineAsync(
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken = default)
    {
        var window = await GetCancelWindowMinutesAsync(cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;

        IQueryable<Order> query;
        if (userId is int uid)
        {
            query = _db.Orders.AsNoTracking().Where(o => o.UserId == uid);
        }
        else
        {
            var sessionId = await _guestSessions.FindValidSessionIdAsync(guestSessionRawToken, cancellationToken);
            if (sessionId is null)
            {
                return [];
            }

            query = _db.Orders.AsNoTracking().Where(o => o.GuestSessionId == sessionId);
        }

        var orders = await query
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .ThenByDescending(o => o.Id)
            .ToListAsync(cancellationToken);

        return orders.Select(o => OrderMapping.ToListItem(o, window, now)).ToList();
    }

    public async Task<OrderDetailDto?> GetMineAsync(
        int orderId,
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken = default)
    {
        var order = await LoadDetailAsync(orderId, cancellationToken);
        if (order is null)
        {
            return null;
        }

        if (!await OwnsAsync(order, userId, guestSessionRawToken, cancellationToken))
        {
            return null;
        }

        return await MapDetailAsync(order, cancellationToken);
    }

    public async Task<OrderDetailDto?> GetByTrackingTokenAsync(
        Guid trackingToken,
        CancellationToken cancellationToken = default)
    {
        var order = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.History)
            .FirstOrDefaultAsync(o => o.TrackingToken == trackingToken, cancellationToken);
        return order is null ? null : await MapDetailAsync(order, cancellationToken);
    }

    private async Task<Order?> LoadDetailAsync(int orderId, CancellationToken cancellationToken)
        => await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.History)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);

    private async Task<bool> OwnsAsync(
        Order order,
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken)
    {
        if (userId is int uid && order.UserId == uid)
        {
            return true;
        }

        if (userId is not null)
        {
            return false;
        }

        var sessionId = await _guestSessions.FindValidSessionIdAsync(guestSessionRawToken, cancellationToken);
        return sessionId is not null && order.GuestSessionId == sessionId;
    }

    private async Task<OrderDetailDto> MapDetailAsync(Order order, CancellationToken cancellationToken)
    {
        var window = await GetCancelWindowMinutesAsync(cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;
        string? email = order.GuestEmail;
        if (email is null && order.UserId is int uid)
        {
            email = await _db.Users.AsNoTracking()
                .Where(u => u.Id == uid)
                .Select(u => u.Email)
                .FirstOrDefaultAsync(cancellationToken);
        }

        return OrderMapping.ToDetail(order, email, window, now);
    }

    private async Task<int> GetCancelWindowMinutesAsync(CancellationToken cancellationToken)
    {
        var raw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.CancellationWindowMinutes)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);
        return int.TryParse(raw, out var m) && m > 0 ? m : 60;
    }
}

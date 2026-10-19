using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Features.GuestSessions;
using Mebel.Application.Features.Orders;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Mebel.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Services.Orders;

public sealed class OrderStatusService : IOrderStatusService
{
    private readonly AppDbContext _db;
    private readonly IGuestSessionService _guestSessions;
    private readonly IOrderEmailSender _emails;
    private readonly TimeProvider _clock;

    public OrderStatusService(
        AppDbContext db,
        IGuestSessionService guestSessions,
        IOrderEmailSender emails,
        TimeProvider clock)
    {
        _db = db;
        _guestSessions = guestSessions;
        _emails = emails;
        _clock = clock;
    }

    public async Task<CancelOrderResult> CancelByCustomerAsync(
        int orderId,
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken = default)
    {
        _db.ChangeTracker.Clear();
        var order = await _db.Orders
            .AsTracking()
            .Include(o => o.Items)
            .Include(o => o.History)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken)
            ?? throw new BusinessException(OrderErrorCodes.OrderNotFound, "Order was not found.", 404);

        if (!await OwnsAsync(order, userId, guestSessionRawToken, cancellationToken))
        {
            throw new BusinessException(OrderErrorCodes.OrderNotFound, "Order was not found.", 404);
        }

        return await CancelAsCustomerAsync(order, userId, cancellationToken);
    }

    public async Task<CancelOrderResult> CancelByTrackingTokenAsync(
        Guid trackingToken,
        CancellationToken cancellationToken = default)
    {
        _db.ChangeTracker.Clear();
        var order = await _db.Orders
            .AsTracking()
            .Include(o => o.Items)
            .Include(o => o.History)
            .FirstOrDefaultAsync(o => o.TrackingToken == trackingToken, cancellationToken)
            ?? throw new BusinessException(OrderErrorCodes.OrderNotFound, "Order was not found.", 404);

        return await CancelAsCustomerAsync(order, userId: null, cancellationToken);
    }

    public async Task CancelTrackedOrderBySystemAsync(
        Order order,
        string note,
        CancellationToken cancellationToken = default)
    {
        if (order.Status == OrderStatus.Canceled)
        {
            return;
        }

        if (!OrderStatusTransitions.IsAllowed(order.Status, OrderStatus.Canceled))
        {
            throw new BusinessException(OrderErrorCodes.CancelNotAllowed, "This order cannot be canceled.", 400);
        }

        if (!_db.Entry(order).Collection(o => o.Items).IsLoaded)
        {
            await _db.Entry(order).Collection(o => o.Items).LoadAsync(cancellationToken);
        }

        await ApplyCancelCoreAsync(order, changedByUserId: null, note, sendEmail: true, cancellationToken);
    }

    public async Task ChangeStatusByAdminAsync(
        int orderId,
        int adminUserId,
        OrderStatus newStatus,
        string? note,
        CancellationToken cancellationToken = default)
    {
        _db.ChangeTracker.Clear();
        var order = await _db.Orders
            .AsTracking()
            .Include(o => o.Items)
            .Include(o => o.History)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken)
            ?? throw new BusinessException(OrderErrorCodes.OrderNotFound, "Order was not found.", 404);

        if (!OrderStatusTransitions.IsAllowed(order.Status, newStatus))
        {
            throw new BusinessException(
                OrderErrorCodes.InvalidStatusTransition,
                "This status change is not allowed.",
                400);
        }

        if (newStatus == OrderStatus.Canceled)
        {
            var cancelNote = string.IsNullOrWhiteSpace(note) ? "Canceled by admin" : note.Trim();
            await ApplyCancelCoreAsync(order, adminUserId, cancelNote, sendEmail: true, cancellationToken);
            await _db.SaveChangesAsync(cancellationToken);
            return;
        }

        if (newStatus is OrderStatus.Processed or OrderStatus.Completed
            && order.PaymentMethod == PaymentMethod.Card
            && order.PaymentStatus != PaymentStatus.Paid)
        {
            throw new BusinessException(
                OrderErrorCodes.PaymentNotPaid,
                "Card orders must be paid before this status change.",
                400);
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        var old = order.Status;
        order.Status = newStatus;
        order.UpdatedAt = now;

        if (newStatus == OrderStatus.Completed
            && order.PaymentMethod == PaymentMethod.COD
            && order.PaymentStatus != PaymentStatus.Paid)
        {
            order.PaymentStatus = PaymentStatus.Paid;
        }

        var historyNote = string.IsNullOrWhiteSpace(note)
            ? $"Status set by admin to {newStatus}"
            : note.Trim();
        order.History.Add(new OrderHistory
        {
            OldStatus = old,
            NewStatus = newStatus,
            ChangedByUserId = adminUserId,
            Note = historyNote,
            CreatedAt = now
        });

        await _db.SaveChangesAsync(cancellationToken);

        var email = await ResolveEmailAsync(order, cancellationToken);
        if (!string.IsNullOrWhiteSpace(email))
        {
            var window = await GetCancelWindowMinutesAsync(cancellationToken);
            var detail = OrderMapping.ToDetail(order, email, window, now);
            _emails.SendOrderStatusChanged(detail, email, order.PreferredLanguage);
        }
    }

    private async Task<CancelOrderResult> CancelAsCustomerAsync(
        Order order,
        int? userId,
        CancellationToken cancellationToken)
    {
        if (order.Status != OrderStatus.InProcess
            || !OrderStatusTransitions.IsAllowed(order.Status, OrderStatus.Canceled))
        {
            throw new BusinessException(OrderErrorCodes.CancelNotAllowed, "This order cannot be canceled.", 400);
        }

        var window = await GetCancelWindowMinutesAsync(cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;
        var (canCancel, _) = OrderMapping.CancelEligibility(order, window, now);
        if (!canCancel)
        {
            throw new BusinessException(
                OrderErrorCodes.CancellationWindowPassed,
                "The cancellation window has passed.",
                400);
        }

        // Guests: ChangedByUserId null; logged-in customers: their user id.
        await ApplyCancelCoreAsync(
            order,
            changedByUserId: userId,
            note: userId is null ? "Canceled by guest" : "Canceled by customer",
            sendEmail: true,
            cancellationToken);

        await _db.SaveChangesAsync(cancellationToken);

        var detail = await MapDetailAfterCancelAsync(order, cancellationToken);
        return new CancelOrderResult(true, detail, null);
    }

    private async Task ApplyCancelCoreAsync(
        Order order,
        int? changedByUserId,
        string note,
        bool sendEmail,
        CancellationToken cancellationToken)
    {
        var now = _clock.GetUtcNow().UtcDateTime;
        foreach (var item in order.Items)
        {
            await _db.ArticleVariants
                .Where(v => v.Id == item.VariantId)
                .ExecuteUpdateAsync(
                    s => s.SetProperty(v => v.Stock, v => v.Stock + item.Quantity),
                    cancellationToken);
        }

        var old = order.Status;
        order.Status = OrderStatus.Canceled;
        if (order.PaymentStatus != PaymentStatus.Paid)
        {
            order.PaymentStatus = PaymentStatus.Failed;
        }

        order.UpdatedAt = now;
        order.History.Add(new OrderHistory
        {
            OldStatus = old,
            NewStatus = OrderStatus.Canceled,
            ChangedByUserId = changedByUserId,
            Note = note + " (stock restored)",
            CreatedAt = now
        });

        if (sendEmail)
        {
            var email = await ResolveEmailAsync(order, cancellationToken);
            if (!string.IsNullOrWhiteSpace(email))
            {
                var window = await GetCancelWindowMinutesAsync(cancellationToken);
                var detail = OrderMapping.ToDetail(order, email, window, now);
                _emails.SendOrderStatusChanged(detail, email, order.PreferredLanguage);
            }
        }
    }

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

    private async Task<OrderDetailDto> MapDetailAfterCancelAsync(Order order, CancellationToken cancellationToken)
    {
        // Reload history for response (in-memory collection may be enough).
        var window = await GetCancelWindowMinutesAsync(cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;
        var email = await ResolveEmailAsync(order, cancellationToken);
        return OrderMapping.ToDetail(order, email, window, now);
    }

    private async Task<string?> ResolveEmailAsync(Order order, CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(order.GuestEmail))
        {
            return order.GuestEmail;
        }

        if (order.UserId is int uid)
        {
            return await _db.Users.AsNoTracking()
                .Where(u => u.Id == uid)
                .Select(u => u.Email)
                .FirstOrDefaultAsync(cancellationToken);
        }

        return null;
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

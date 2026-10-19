using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Orders;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Orders;

public sealed class PaymentCompletionService : IPaymentCompletionService
{
    private readonly AppDbContext _db;
    private readonly IOrderEmailSender _emails;
    private readonly IOrderStatusService _status;
    private readonly PaymentOptions _payment;
    private readonly TimeProvider _clock;

    public PaymentCompletionService(
        AppDbContext db,
        IOrderEmailSender emails,
        IOrderStatusService status,
        IOptions<PaymentOptions> payment,
        TimeProvider clock)
    {
        _db = db;
        _emails = emails;
        _status = status;
        _payment = payment.Value;
        _clock = clock;
    }

    public async Task<OrderSummaryDto> MarkPaidAsync(string providerRef, CancellationToken cancellationToken = default)
    {
        EnsureMockEnabled();
        _db.ChangeTracker.Clear();
        var payment = await LoadPaymentForUpdateAsync(providerRef, cancellationToken);
        if (payment.Status == PaymentStatus.Paid)
        {
            return OrderMapping.ToSummary(payment.Order);
        }

        if (payment.Status != PaymentStatus.Pending || payment.Order.Status != OrderStatus.InProcess)
        {
            throw new BusinessException(OrderErrorCodes.PaymentAlreadyFinalized, "Payment already finalized.", 409);
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        payment.Status = PaymentStatus.Paid;
        payment.UpdatedAt = now;
        payment.Order.PaymentStatus = PaymentStatus.Paid;
        payment.Order.UpdatedAt = now;
        await _db.SaveChangesAsync(cancellationToken);

        var email = payment.Order.GuestEmail
                    ?? await _db.Users.AsNoTracking()
                        .Where(u => u.Id == payment.Order.UserId)
                        .Select(u => u.Email)
                        .FirstAsync(cancellationToken);
        _emails.SendOrderConfirmation(OrderMapping.ToSummary(payment.Order), email, payment.Order.PreferredLanguage);
        return OrderMapping.ToSummary(payment.Order);
    }

    public async Task<OrderSummaryDto> MarkFailedAsync(string providerRef, CancellationToken cancellationToken = default)
    {
        EnsureMockEnabled();
        _db.ChangeTracker.Clear();
        var payment = await LoadPaymentForUpdateAsync(providerRef, cancellationToken);
        if (payment.Status is PaymentStatus.Failed or PaymentStatus.Paid
            || payment.Order.Status == OrderStatus.Canceled)
        {
            return OrderMapping.ToSummary(payment.Order);
        }

        await _status.CancelTrackedOrderBySystemAsync(payment.Order, "Card payment failed", cancellationToken);
        payment.Status = PaymentStatus.Failed;
        payment.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
        await _db.SaveChangesAsync(cancellationToken);
        return OrderMapping.ToSummary(payment.Order);
    }

    public async Task CancelTimedOutPendingCardOrdersAsync(CancellationToken cancellationToken = default)
    {
        var minutes = await GetTimeoutMinutesAsync(cancellationToken);
        var cutoff = _clock.GetUtcNow().UtcDateTime.AddMinutes(-minutes);
        var ids = await _db.Orders.AsNoTracking()
            .Where(o => o.PaymentMethod == PaymentMethod.Card
                        && o.PaymentStatus == PaymentStatus.Pending
                        && o.Status == OrderStatus.InProcess
                        && o.CreatedAt <= cutoff)
            .Select(o => o.Id)
            .ToListAsync(cancellationToken);

        foreach (var id in ids)
        {
            _db.ChangeTracker.Clear();
            var payment = await _db.Payments
                .AsTracking()
                .Include(p => p.Order)
                .ThenInclude(o => o.Items)
                .FirstOrDefaultAsync(
                    p => p.OrderId == id && p.Provider == "Mock" && p.Status == PaymentStatus.Pending,
                    cancellationToken);
            if (payment is null)
            {
                var order = await _db.Orders.AsTracking().Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id, cancellationToken);
                if (order is not null)
                {
                    await _status.CancelTrackedOrderBySystemAsync(order, "Payment timed out", cancellationToken);
                    await _db.SaveChangesAsync(cancellationToken);
                }

                continue;
            }

            await _status.CancelTrackedOrderBySystemAsync(payment.Order, "Payment timed out", cancellationToken);
            payment.Status = PaymentStatus.Failed;
            payment.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
            await _db.SaveChangesAsync(cancellationToken);
        }
    }

    private async Task<Payment> LoadPaymentForUpdateAsync(string providerRef, CancellationToken cancellationToken)
    {
        var payment = await _db.Payments
            .AsTracking()
            .Include(p => p.Order)
            .ThenInclude(o => o.Items)
            .FirstOrDefaultAsync(p => p.Provider == "Mock" && p.ProviderRef == providerRef, cancellationToken);
        return payment
               ?? throw new BusinessException(OrderErrorCodes.PaymentNotFound, "Payment was not found.", 404);
    }

    private void EnsureMockEnabled()
    {
        if (!_payment.MockPaymentPageEnabled)
        {
            throw new BusinessException(OrderErrorCodes.MockPaymentDisabled, "Mock payment is disabled.", 403);
        }
    }

    private async Task<int> GetTimeoutMinutesAsync(CancellationToken cancellationToken)
    {
        var raw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.PaymentTimeoutMinutes)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);
        return int.TryParse(raw, out var m) && m > 0 ? m : 30;
    }
}

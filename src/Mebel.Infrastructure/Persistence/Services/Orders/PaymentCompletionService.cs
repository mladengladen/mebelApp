using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Orders;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Orders;

public sealed class PaymentCompletionService : IPaymentCompletionService
{
    private readonly AppDbContext _db;
    private readonly IOrderEmailSender _emails;
    private readonly PaymentOptions _payment;
    private readonly TimeProvider _clock;

    public PaymentCompletionService(
        AppDbContext db,
        IOrderEmailSender emails,
        IOptions<PaymentOptions> payment,
        TimeProvider clock)
    {
        _db = db;
        _emails = emails;
        _payment = payment.Value;
        _clock = clock;
    }

    public async Task<OrderSummaryDto> MarkPaidAsync(string providerRef, CancellationToken cancellationToken = default)
    {
        EnsureMockEnabled();
        var payment = await LoadPaymentAsync(providerRef, cancellationToken);
        if (payment.Status == PaymentStatus.Paid)
        {
            return Map(payment.Order);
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
        _db.Payments.Update(payment);
        _db.Orders.Update(payment.Order);
        await _db.SaveChangesAsync(cancellationToken);

        var email = payment.Order.GuestEmail
                    ?? await _db.Users.AsNoTracking()
                        .Where(u => u.Id == payment.Order.UserId)
                        .Select(u => u.Email)
                        .FirstAsync(cancellationToken);
        _emails.SendOrderConfirmation(Map(payment.Order), email, payment.Order.PreferredLanguage);
        return Map(payment.Order);
    }

    public async Task<OrderSummaryDto> MarkFailedAsync(string providerRef, CancellationToken cancellationToken = default)
    {
        EnsureMockEnabled();
        var payment = await LoadPaymentAsync(providerRef, cancellationToken);
        if (payment.Status is PaymentStatus.Failed or PaymentStatus.Paid
            || payment.Order.Status == OrderStatus.Canceled)
        {
            return Map(payment.Order);
        }

        await CancelOrderAsync(payment.OrderId, "Card payment failed", cancellationToken);
        payment = await LoadPaymentAsync(providerRef, cancellationToken);
        payment.Status = PaymentStatus.Failed;
        payment.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
        _db.Payments.Update(payment);
        await _db.SaveChangesAsync(cancellationToken);
        return Map(payment.Order);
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
            await CancelOrderAsync(id, "Payment timed out", cancellationToken);
            var pendingPays = await _db.Payments
                .Where(p => p.OrderId == id && p.Status == PaymentStatus.Pending)
                .ToListAsync(cancellationToken);
            foreach (var p in pendingPays)
            {
                p.Status = PaymentStatus.Failed;
                p.UpdatedAt = _clock.GetUtcNow().UtcDateTime;
            }

            if (pendingPays.Count > 0)
            {
                await _db.SaveChangesAsync(cancellationToken);
            }
        }
    }

    private async Task CancelOrderAsync(int orderId, string note, CancellationToken cancellationToken)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);
        if (order is null || order.Status == OrderStatus.Canceled)
        {
            return;
        }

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
        order.PaymentStatus = order.PaymentStatus == PaymentStatus.Paid ? order.PaymentStatus : PaymentStatus.Failed;
        order.UpdatedAt = now;
        order.History.Add(new Domain.Entities.OrderHistory
        {
            OldStatus = old,
            NewStatus = OrderStatus.Canceled,
            ChangedByUserId = null,
            Note = note,
            CreatedAt = now
        });
        _db.Orders.Update(order);
        await _db.SaveChangesAsync(cancellationToken);
    }

    private async Task<Domain.Entities.Payment> LoadPaymentAsync(string providerRef, CancellationToken cancellationToken)
    {
        var payment = await _db.Payments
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

    private static OrderSummaryDto Map(Domain.Entities.Order order) => new(
        order.Id,
        order.OrderNumber,
        order.TrackingToken,
        order.Status,
        order.PaymentStatus,
        order.PaymentMethod,
        order.DeliveryMethod,
        order.Subtotal,
        order.DiscountTotal,
        order.DeliveryFee,
        order.Total,
        order.VatRatePercent,
        order.VatAmount,
        order.Currency,
        order.Items.Select(i => new OrderItemSummaryDto(
            i.VariantId,
            string.IsNullOrWhiteSpace(i.ArticleNameEn) ? i.ArticleName : i.ArticleNameEn!,
            i.Sku,
            i.Quantity,
            i.FinalUnitPrice,
            i.LineTotal)).ToList());
}

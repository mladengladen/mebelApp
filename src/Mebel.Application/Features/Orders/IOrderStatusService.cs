using Mebel.Domain.Entities;

namespace Mebel.Application.Features.Orders;

public interface IOrderStatusService
{
    /// <summary>Customer or guest cancel while In process and inside CancellationWindowMinutes.</summary>
    Task<CancelOrderResult> CancelByCustomerAsync(
        int orderId,
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken = default);

    /// <summary>Cancel via public tracking token under the same customer window rules.</summary>
    Task<CancelOrderResult> CancelByTrackingTokenAsync(
        Guid trackingToken,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// System cancel (payment fail / timeout). Order must be tracked with Items loaded.
    /// Does not check the customer cancellation window. Caller saves changes.
    /// </summary>
    Task CancelTrackedOrderBySystemAsync(
        Order order,
        string note,
        CancellationToken cancellationToken = default);
}

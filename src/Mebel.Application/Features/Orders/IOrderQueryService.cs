namespace Mebel.Application.Features.Orders;

public interface IOrderQueryService
{
    Task<IReadOnlyList<OrderListItemDto>> ListMineAsync(
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken = default);

    Task<OrderDetailDto?> GetMineAsync(
        int orderId,
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken = default);

    Task<OrderDetailDto?> GetByTrackingTokenAsync(
        Guid trackingToken,
        CancellationToken cancellationToken = default);
}

namespace Mebel.Application.Features.Orders;

public interface IOrderPlacementService
{
    Task<PlaceOrderResult> PlaceAsync(
        PlaceOrderRequest request,
        Guid? idempotencyKey,
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken = default);
}

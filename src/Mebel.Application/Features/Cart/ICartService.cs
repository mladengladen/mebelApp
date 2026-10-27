using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Cart;

public interface ICartService
{
    Task<CartPriceResponse> PriceAsync(
        IReadOnlyList<CartLineRequest> items,
        DeliveryMethod deliveryMethod,
        int? settlementId = null,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Validates cart for checkout. When items must be removed, Ok=false and RemovedItems is populated.
    /// </summary>
    Task<CartValidateResponse> ValidateAsync(
        IReadOnlyList<CartLineRequest> items,
        DeliveryMethod deliveryMethod,
        int? userId,
        int? settlementId = null,
        CancellationToken cancellationToken = default);
}

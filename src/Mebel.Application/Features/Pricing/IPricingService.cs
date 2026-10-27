using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Pricing;

public interface IPricingService
{
    Task<IReadOnlyDictionary<int, PriceDto>> GetVariantPricesAsync(
        IEnumerable<int> variantIds,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyDictionary<int, ArticleCardPriceDto>> GetArticlePricesAsync(
        IEnumerable<int> articleIds,
        CancellationToken cancellationToken = default);

    Task<OrderPricingDto> PriceOrderAsync(
        IEnumerable<(int VariantId, int Quantity)> items,
        DeliveryMethod deliveryMethod,
        int? settlementId = null,
        CancellationToken cancellationToken = default);
}

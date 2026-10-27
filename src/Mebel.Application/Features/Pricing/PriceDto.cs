namespace Mebel.Application.Features.Pricing;

/// <summary>Canonical price shape for every API that shows a price.</summary>
public sealed record PriceDto(
    decimal OriginalPrice,
    decimal FinalPrice,
    decimal DiscountAmount,
    decimal? DiscountPercent,
    bool HasPromotion,
    int? PromotionId);

public sealed record ArticleCardPriceDto(
    int ArticleId,
    PriceDto Price,
    bool ShowFrom);

public sealed record PricedLineDto(
    int VariantId,
    int Quantity,
    PriceDto UnitPrice,
    decimal LineTotal);

public sealed record OrderPricingDto(
    IReadOnlyList<PricedLineDto> Lines,
    decimal Subtotal,
    decimal DiscountTotal,
    decimal DeliveryFee,
    decimal Total,
    decimal VatRatePercent,
    decimal VatAmount);

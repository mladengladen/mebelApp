using Mebel.Application.Features.Pricing;
using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Cart;

public sealed class CartLineRequest
{
    public int VariantId { get; set; }
    public int Quantity { get; set; }
    /// <summary>What the client last displayed; compared only, never charged.</summary>
    public decimal? DisplayedFinalUnitPrice { get; set; }
}

public sealed class PriceCartRequest
{
    public List<CartLineRequest> Items { get; set; } = [];
    /// <summary>
    /// Defaults to Pickup so cart pricing is subtotal-only until checkout
    /// explicitly chooses Delivery (which applies Settings DeliveryFee).
    /// </summary>
    public DeliveryMethod DeliveryMethod { get; set; } = DeliveryMethod.Pickup;
    /// <summary>When Delivery, optional settlement for per-city fee (null = global Settings fee).</summary>
    public int? SettlementId { get; set; }
}

public sealed record CartLineResponse(
    int VariantId,
    int Quantity,
    string ArticleName,
    string ArticleSlug,
    string? ImageUrl,
    /// <summary>Variant option names (English when present, otherwise Macedonian).</summary>
    string? FabricMaterialName,
    string? FabricName,
    string? ColorName,
    /// <summary>Effective dimensions text, e.g. "200 x 90 x 80 cm".</summary>
    string? Dimensions,
    PriceDto UnitPrice,
    decimal LineTotal,
    /// <summary>Always InStock for orderable variants (stock is not tracked).</summary>
    string StockState,
    int? StockLeft);

public sealed record RemovedCartItemDto(
    int VariantId,
    string ArticleName,
    string ReasonCode);

public sealed record CartPriceResponse(
    IReadOnlyList<CartLineResponse> Lines,
    decimal Subtotal,
    decimal DiscountTotal,
    decimal DeliveryFee,
    decimal Total,
    decimal VatRatePercent,
    decimal VatAmount,
    decimal MinimumOrderAmount,
    bool MeetsMinimumOrder);

public sealed record CartValidateResponse(
    bool Ok,
    IReadOnlyList<RemovedCartItemDto> RemovedItems,
    CartPriceResponse? Cart,
    string? ErrorCode);

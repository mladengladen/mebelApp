using Mebel.Application.Features.Cart;
using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Orders;

public sealed class PlaceOrderRequest
{
    public List<CartLineRequest> Items { get; set; } = [];
    public DeliveryMethod DeliveryMethod { get; set; } = DeliveryMethod.Delivery;
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.COD;
    public bool TermsAccepted { get; set; }
    public string? GuestEmail { get; set; }
    public string Phone { get; set; } = string.Empty;
    public string? PhoneCountryPrefix { get; set; } = "+389";
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public int? SettlementId { get; set; }
    public string? Street { get; set; }
    public string? StreetNumber { get; set; }
    public string? BuildingNumber { get; set; }
    public string? BlockEntrance { get; set; }
    public string? Apartment { get; set; }
    public string? AdditionalPhone { get; set; }
    public string? Note { get; set; }
    public string? PreferredLanguage { get; set; }
    public string? BotToken { get; set; }
}

public sealed record PlaceOrderResult(
    bool Ok,
    OrderSummaryDto? Order,
    string? PaymentRedirectUrl,
    string? GuestSessionRawToken,
    DateTime? GuestSessionExpiresAt,
    CartValidateResponse? Validation,
    string? ErrorCode);

public sealed record OrderSummaryDto(
    int Id,
    string OrderNumber,
    Guid TrackingToken,
    OrderStatus Status,
    PaymentStatus PaymentStatus,
    PaymentMethod PaymentMethod,
    DeliveryMethod DeliveryMethod,
    decimal Subtotal,
    decimal DiscountTotal,
    decimal DeliveryFee,
    decimal Total,
    decimal VatRatePercent,
    decimal VatAmount,
    string Currency,
    IReadOnlyList<OrderItemSummaryDto> Items);

public sealed record OrderItemSummaryDto(
    int VariantId,
    string ArticleName,
    string Sku,
    int Quantity,
    decimal FinalUnitPrice,
    decimal LineTotal,
    string? Dimensions = null,
    string? Color = null,
    string? Fabric = null,
    string? Material = null,
    /// <summary>Live catalog thumb (variant image, else article default). Admin detail enrichment.</summary>
    string? ImageUrl = null,
    /// <summary>Live color hex from catalog. Admin detail enrichment.</summary>
    string? ColorHex = null);

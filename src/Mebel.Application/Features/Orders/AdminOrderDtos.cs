using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Orders;

public sealed class AdminOrderListQuery
{
    public OrderStatus? Status { get; set; }
    public PaymentStatus? PaymentStatus { get; set; }
    public DeliveryMethod? DeliveryMethod { get; set; }
    /// <summary>Inclusive UTC date start (date-only from client is fine).</summary>
    public DateOnly? FromDate { get; set; }
    /// <summary>Inclusive UTC date end.</summary>
    public DateOnly? ToDate { get; set; }
    /// <summary>Matches guest email, account email, order number, or ship name (contains).</summary>
    public string? Customer { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 24;
}

public sealed record AdminOrderListItemDto(
    int Id,
    string OrderNumber,
    OrderStatus Status,
    PaymentStatus PaymentStatus,
    PaymentMethod PaymentMethod,
    DeliveryMethod DeliveryMethod,
    decimal Total,
    string Currency,
    DateTime CreatedAt,
    string? CustomerLabel,
    string? ContactEmail,
    int ItemCount);

public sealed record AdminOrderListResponse(
    IReadOnlyList<AdminOrderListItemDto> Items,
    int Page,
    int PageSize,
    int TotalCount,
    /// <summary>Chip counts: same filters except status.</summary>
    int AllCount,
    int InProcessCount,
    int ProcessedCount,
    int CompletedCount,
    int CanceledCount);

public sealed record AdminOrderDetailDto(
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
    DateTime CreatedAt,
    string? ContactEmail,
    string? ContactPhone,
    string? CustomerLabel,
    int? UserId,
    string? ShipFirstName,
    string? ShipLastName,
    string? ShipSettlement,
    string? ShipStreet,
    string? ShipStreetNumber,
    string? ShipBuildingNumber,
    string? ShipBlockEntrance,
    string? ShipApartment,
    IReadOnlyList<OrderItemSummaryDto> Items,
    IReadOnlyList<OrderHistoryEntryDto> History,
    IReadOnlyList<OrderStatus> AllowedNextStatuses);

public sealed class AdminChangeOrderStatusRequest
{
    public OrderStatus NewStatus { get; set; }
    public string? Note { get; set; }
}

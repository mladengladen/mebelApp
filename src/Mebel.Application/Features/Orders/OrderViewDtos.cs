using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Orders;

public sealed record OrderHistoryEntryDto(
    int Id,
    OrderStatus? OldStatus,
    OrderStatus NewStatus,
    string? Note,
    DateTime CreatedAt);

public sealed record OrderListItemDto(
    int Id,
    string OrderNumber,
    Guid TrackingToken,
    OrderStatus Status,
    PaymentStatus PaymentStatus,
    PaymentMethod PaymentMethod,
    DeliveryMethod DeliveryMethod,
    decimal Total,
    string Currency,
    DateTime CreatedAt,
    bool CanCancel,
    DateTime? CancelDeadlineUtc,
    int ItemCount);

public sealed record OrderDetailDto(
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
    bool CanCancel,
    DateTime? CancelDeadlineUtc,
    string? ContactEmail,
    string? ContactPhone,
    string? ShipFirstName,
    string? ShipLastName,
    string? ShipSettlement,
    string? ShipStreet,
    string? ShipStreetNumber,
    string? ShipBuildingNumber,
    string? ShipBlockEntrance,
    string? ShipApartment,
    IReadOnlyList<OrderItemSummaryDto> Items,
    IReadOnlyList<OrderHistoryEntryDto> History);

public sealed record CancelOrderResult(bool Ok, OrderDetailDto? Order, string? ErrorCode);

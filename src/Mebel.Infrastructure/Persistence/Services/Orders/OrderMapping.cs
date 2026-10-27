using Mebel.Application.Features.Orders;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;

namespace Mebel.Infrastructure.Persistence.Services.Orders;

internal static class OrderMapping
{
    public static OrderSummaryDto ToSummary(Order order) => new(
        order.Id,
        order.OrderNumber,
        order.TrackingToken,
        order.Status,
        order.PaymentStatus,
        order.PaymentMethod,
        order.DeliveryMethod,
        order.Subtotal,
        order.DiscountTotal,
        order.DeliveryFee,
        order.Total,
        order.VatRatePercent,
        order.VatAmount,
        order.Currency,
        order.Items.Select(ToItem).ToList());

    public static OrderItemSummaryDto ToItem(OrderItem i) => new(
        i.VariantId,
        string.IsNullOrWhiteSpace(i.ArticleNameEn) ? i.ArticleName : i.ArticleNameEn!,
        i.Sku,
        i.Quantity,
        i.FinalUnitPrice,
        i.LineTotal,
        i.Dimensions,
        string.IsNullOrWhiteSpace(i.ColorEn) ? i.ColorMk : i.ColorEn,
        string.IsNullOrWhiteSpace(i.FabricEn) ? i.FabricMk : i.FabricEn,
        string.IsNullOrWhiteSpace(i.MaterialEn) ? i.MaterialMk : i.MaterialEn);

    public static OrderListItemDto ToListItem(Order order, int cancelWindowMinutes, DateTime utcNow)
    {
        var (canCancel, deadline) = CancelEligibility(order, cancelWindowMinutes, utcNow);
        return new OrderListItemDto(
            order.Id,
            order.OrderNumber,
            order.TrackingToken,
            order.Status,
            order.PaymentStatus,
            order.PaymentMethod,
            order.DeliveryMethod,
            order.Total,
            order.Currency,
            order.CreatedAt,
            canCancel,
            deadline,
            order.Items.Sum(i => i.Quantity));
    }

    public static OrderDetailDto ToDetail(
        Order order,
        string? contactEmail,
        int cancelWindowMinutes,
        DateTime utcNow)
    {
        var (canCancel, deadline) = CancelEligibility(order, cancelWindowMinutes, utcNow);
        var history = order.History
            .OrderBy(h => h.CreatedAt)
            .ThenBy(h => h.Id)
            .Select(h => new OrderHistoryEntryDto(h.Id, h.OldStatus, h.NewStatus, h.Note, h.CreatedAt))
            .ToList();

        return new OrderDetailDto(
            order.Id,
            order.OrderNumber,
            order.TrackingToken,
            order.Status,
            order.PaymentStatus,
            order.PaymentMethod,
            order.DeliveryMethod,
            order.Subtotal,
            order.DiscountTotal,
            order.DeliveryFee,
            order.Total,
            order.VatRatePercent,
            order.VatAmount,
            order.Currency,
            order.CreatedAt,
            canCancel,
            deadline,
            contactEmail,
            order.ShipPhone ?? order.GuestPhone,
            order.ShipFirstName,
            order.ShipLastName,
            order.ShipSettlement,
            order.ShipStreet,
            order.ShipStreetNumber,
            order.ShipBuildingNumber,
            order.ShipBlockEntrance,
            order.ShipApartment,
            order.Items.Select(ToItem).ToList(),
            history);
    }

    public static (bool CanCancel, DateTime? DeadlineUtc) CancelEligibility(
        Order order,
        int cancelWindowMinutes,
        DateTime utcNow)
    {
        if (order.Status != OrderStatus.InProcess || cancelWindowMinutes <= 0)
        {
            return (false, null);
        }

        var deadline = order.CreatedAt.AddMinutes(cancelWindowMinutes);
        return (utcNow <= deadline, deadline);
    }
}

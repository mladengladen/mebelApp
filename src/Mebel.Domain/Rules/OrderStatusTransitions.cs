using Mebel.Domain.Enums;

namespace Mebel.Domain.Rules;

/// <summary>Allowed order status transitions; enforced by OrderStatusService in Application.</summary>
public static class OrderStatusTransitions
{
    public static bool IsAllowed(OrderStatus from, OrderStatus to) => (from, to) switch
    {
        (OrderStatus.InProcess, OrderStatus.Processed) => true,
        (OrderStatus.InProcess, OrderStatus.Canceled) => true,
        (OrderStatus.Processed, OrderStatus.Completed) => true,
        (OrderStatus.Processed, OrderStatus.Canceled) => true,
        _ => false
    };
}

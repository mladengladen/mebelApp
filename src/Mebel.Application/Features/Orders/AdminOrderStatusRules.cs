using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Mebel.Domain.Rules;

namespace Mebel.Application.Features.Orders;

public static class AdminOrderStatusRules
{
    public static IReadOnlyList<OrderStatus> GetAllowedNextStatuses(Order order)
    {
        var next = new List<OrderStatus>();
        foreach (var candidate in new[]
                 {
                     OrderStatus.Processed,
                     OrderStatus.Completed,
                     OrderStatus.Canceled
                 })
        {
            if (!OrderStatusTransitions.IsAllowed(order.Status, candidate))
            {
                continue;
            }

            if (candidate == OrderStatus.Processed
                && order.PaymentMethod == PaymentMethod.Card
                && order.PaymentStatus != PaymentStatus.Paid)
            {
                continue;
            }

            if (candidate == OrderStatus.Completed
                && order.PaymentMethod == PaymentMethod.Card
                && order.PaymentStatus != PaymentStatus.Paid)
            {
                continue;
            }

            next.Add(candidate);
        }

        return next;
    }
}

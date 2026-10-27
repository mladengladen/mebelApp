using Mebel.Application.Features.Orders;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Xunit;

namespace Mebel.Application.Tests.Orders;

public sealed class AdminOrderAllowedStatusesTests
{
    [Fact]
    public void InProcess_Cod_AllowsProcessedAndCanceled()
    {
        var order = new Order
        {
            Status = OrderStatus.InProcess,
            PaymentMethod = PaymentMethod.COD,
            PaymentStatus = PaymentStatus.Pending,
        };
        var next = AdminOrderStatusRules.GetAllowedNextStatuses(order);
        Assert.Contains(OrderStatus.Processed, next);
        Assert.Contains(OrderStatus.Canceled, next);
        Assert.DoesNotContain(OrderStatus.Completed, next);
    }

    [Fact]
    public void InProcess_UnpaidCard_OnlyCanceled()
    {
        var order = new Order
        {
            Status = OrderStatus.InProcess,
            PaymentMethod = PaymentMethod.Card,
            PaymentStatus = PaymentStatus.Pending,
        };
        var next = AdminOrderStatusRules.GetAllowedNextStatuses(order);
        Assert.Equal(new[] { OrderStatus.Canceled }, next);
    }

    [Fact]
    public void Processed_Cod_AllowsCompletedAndCanceled()
    {
        var order = new Order
        {
            Status = OrderStatus.Processed,
            PaymentMethod = PaymentMethod.COD,
            PaymentStatus = PaymentStatus.Pending,
        };
        var next = AdminOrderStatusRules.GetAllowedNextStatuses(order);
        Assert.Contains(OrderStatus.Completed, next);
        Assert.Contains(OrderStatus.Canceled, next);
    }
}

using Mebel.Domain.Enums;
using Mebel.Domain.Rules;
using Xunit;

namespace Mebel.Application.Tests.Orders;

public sealed class OrderStatusTransitionsTests
{
    [Theory]
    [InlineData(OrderStatus.InProcess, OrderStatus.Processed, true)]
    [InlineData(OrderStatus.InProcess, OrderStatus.Canceled, true)]
    [InlineData(OrderStatus.Processed, OrderStatus.Completed, true)]
    [InlineData(OrderStatus.Processed, OrderStatus.Canceled, true)]
    [InlineData(OrderStatus.Completed, OrderStatus.Canceled, false)]
    [InlineData(OrderStatus.Canceled, OrderStatus.InProcess, false)]
    [InlineData(OrderStatus.InProcess, OrderStatus.Completed, false)]
    public void IsAllowed_MatchesScopeTable(OrderStatus from, OrderStatus to, bool expected)
    {
        Assert.Equal(expected, OrderStatusTransitions.IsAllowed(from, to));
    }
}

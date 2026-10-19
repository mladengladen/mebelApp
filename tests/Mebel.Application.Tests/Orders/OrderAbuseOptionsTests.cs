using Mebel.Application.Common.Options;
using Mebel.Application.Features.Cart;
using Mebel.Application.Features.Orders;
using Xunit;

namespace Mebel.Application.Tests.Orders;

public sealed class OrderAbuseOptionsTests
{
    [Fact]
    public void Defaults_AreSaneForGuestCod()
    {
        var opts = new OrderAbuseOptions();
        Assert.True(opts.MaxQuantityPerLine > 0);
        Assert.True(opts.MaxTotalQuantity >= opts.MaxQuantityPerLine);
        Assert.True(opts.MaxOpenInProcessOrders > 0);
    }

    [Fact]
    public void ErrorCodes_AreStableForClients()
    {
        Assert.Equal("TermsNotAccepted", OrderErrorCodes.TermsNotAccepted);
        Assert.Equal("IdempotencyKeyRequired", OrderErrorCodes.IdempotencyKeyRequired);
        Assert.Equal("TooManyOpenOrders", OrderErrorCodes.TooManyOpenOrders);
        Assert.Equal("OutOfStock", CartErrorCodes.OutOfStock);
        Assert.Equal("PriceChanged", CartErrorCodes.PriceChanged);
    }
}

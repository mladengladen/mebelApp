using Mebel.Application.Features.Pricing;
using Mebel.Domain.Enums;
using Xunit;

namespace Mebel.Application.Tests.Pricing;

public sealed class PriceCalculatorTests
{
    [Fact]
    public void Apply_Percent_RoundsAwayFromZero()
    {
        var price = PriceCalculator.Apply(10000m, DiscountType.Percent, 15m, 1);
        Assert.Equal(10000m, price.OriginalPrice);
        Assert.Equal(8500m, price.FinalPrice);
        Assert.Equal(1500m, price.DiscountAmount);
        Assert.Equal(15m, price.DiscountPercent);
        Assert.True(price.HasPromotion);
        Assert.Equal(1, price.PromotionId);
    }

    [Fact]
    public void Apply_AmountOff_DoesNotGoNegative()
    {
        var price = PriceCalculator.Apply(100m, DiscountType.AmountOff, 250m, 2);
        Assert.Equal(0m, price.FinalPrice);
        Assert.Equal(100m, price.DiscountAmount);
    }

    [Fact]
    public void Apply_FixedPrice_UsesPromotionValue()
    {
        var price = PriceCalculator.Apply(5000m, DiscountType.FixedPrice, 3999.5m, 3);
        Assert.Equal(3999.5m, price.FinalPrice);
        Assert.Equal(1000.5m, price.DiscountAmount);
    }

    [Fact]
    public void Apply_NoPromotion_ReturnsOriginal()
    {
        var price = PriceCalculator.Apply(1200.456m, null, 0, null);
        Assert.Equal(1200.46m, price.OriginalPrice);
        Assert.Equal(1200.46m, price.FinalPrice);
        Assert.False(price.HasPromotion);
    }

    [Theory]
    [InlineData(0, "OutOfStock")]
    [InlineData(3, "LowStock")]
    [InlineData(10, "InStock")]
    public void StockState_UsesThreshold(int stock, string expected)
    {
        var state = StockStateCalculator.FromStock(stock, lowStockThreshold: 5);
        Assert.Equal(expected, state.State);
        if (expected == "LowStock")
        {
            Assert.Equal(stock, state.StockLeft);
        }
    }
}

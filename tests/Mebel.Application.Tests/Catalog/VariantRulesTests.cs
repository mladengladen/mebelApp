using Mebel.Application.Features.Catalog;
using Xunit;

namespace Mebel.Application.Tests.Catalog;

public sealed class VariantRulesTests
{
    [Fact]
    public void CombinationKey_TreatsNullsAsEqual()
    {
        Assert.Equal(
            VariantRules.CombinationKey(1, null, null),
            VariantRules.CombinationKey(1, null, null));
        Assert.NotEqual(
            VariantRules.CombinationKey(1, null, null),
            VariantRules.CombinationKey(1, null, 2));
        Assert.NotEqual(
            VariantRules.CombinationKey(null, 1, null),
            VariantRules.CombinationKey(1, null, null));
    }

    [Fact]
    public void FindDuplicate_DetectsRepeatedCombinationIncludingNulls()
    {
        var duplicate = VariantRules.FindDuplicate(
        [
            (1, 2, 3),
            (1, null, null),
            (1, null, null),
        ]);

        Assert.Equal(VariantRules.CombinationKey(1, null, null), duplicate);
    }

    [Fact]
    public void FindDuplicate_ReturnsNullWhenAllCombinationsAreUnique()
    {
        var duplicate = VariantRules.FindDuplicate(
        [
            (1, 2, 3),
            (1, 2, null),
            (1, null, 3),
            (null, 2, 3),
            (null, null, null),
        ]);

        Assert.Null(duplicate);
    }

    [Fact]
    public void EffectivePrice_PrefersCustomOverArticleDefault()
    {
        Assert.Equal(900m, VariantRules.EffectivePrice(900m, 1000m));
        Assert.Equal(1000m, VariantRules.EffectivePrice(null, 1000m));
        Assert.Equal(0m, VariantRules.EffectivePrice(0m, 1000m));
    }

    [Fact]
    public void EffectiveDimension_PrefersCustomOverArticleDefault()
    {
        Assert.Equal(120m, VariantRules.EffectiveDimension(120m, 100m));
        Assert.Equal(100m, VariantRules.EffectiveDimension(null, 100m));
        Assert.Null(VariantRules.EffectiveDimension(null, null));
    }
}

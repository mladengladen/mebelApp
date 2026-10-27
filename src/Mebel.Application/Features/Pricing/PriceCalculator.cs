using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Pricing;

public static class PriceCalculator
{
    public static PriceDto Apply(decimal originalPrice, DiscountType? discountType, decimal discountValue, int? promotionId)
    {
        var original = Round(originalPrice);
        if (discountType is null || promotionId is null)
        {
            return new PriceDto(original, original, 0m, null, false, null);
        }

        decimal final = discountType.Value switch
        {
            DiscountType.Percent => Round(original * (1 - ClampPercent(discountValue) / 100m)),
            DiscountType.AmountOff => Round(Math.Max(0, original - discountValue)),
            DiscountType.FixedPrice => Round(Math.Max(0, discountValue)),
            _ => original
        };

        if (final > original)
        {
            final = original;
        }

        var discountAmount = Round(original - final);
        decimal? discountPercent = null;
        if (original > 0 && discountAmount > 0)
        {
            discountPercent = discountType == DiscountType.Percent
                ? ClampPercent(discountValue)
                : Round(discountAmount / original * 100m);
        }

        return new PriceDto(original, final, discountAmount, discountPercent, discountAmount > 0, promotionId);
    }

    public static decimal Round(decimal value)
        => Math.Round(value, 2, MidpointRounding.AwayFromZero);

    private static decimal ClampPercent(decimal value) => Math.Clamp(value, 1m, 100m);
}

namespace Mebel.Application.Features.Catalog.Admin;

/// <summary>Promotion overlap rule (store-local dates already converted to UTC by the caller).</summary>
public static class PromotionOverlapRules
{
    /// <summary>
    /// Two limited promotions overlap unless one starts after the other ends.
    /// A permanent promotion overlaps every other permanent and every limited that has not ended.
    /// </summary>
    public static bool Overlaps(
        bool aLimited, DateTime? aStart, DateTime? aEnd,
        bool bLimited, DateTime? bStart, DateTime? bEnd)
    {
        if (!aLimited && !bLimited)
        {
            return true;
        }

        if (!aLimited || !bLimited)
        {
            return true;
        }

        if (aStart is null || aEnd is null || bStart is null || bEnd is null)
        {
            return true;
        }

        return !(aStart > bEnd || bStart > aEnd);
    }
}

namespace Mebel.Application.Features.Catalog;

/// <summary>Pure rules for article variants (no database access), shared by services and unit tests.</summary>
public static class VariantRules
{
    /// <summary>
    /// Identity of a variant inside its article: (fabric material, fabric, colour). NULL is a value of its own,
    /// so two variants with no fabric/no colour and the same fabric material are duplicates ("NULLs are equal").
    /// </summary>
    public static string CombinationKey(int? fabricMaterialId, int? fabricId, int? colorId)
        => $"{fabricMaterialId?.ToString() ?? "_"}|{fabricId?.ToString() ?? "_"}|{colorId?.ToString() ?? "_"}";

    /// <summary>Returns the first combination that occurs more than once, or null when all are unique.</summary>
    public static string? FindDuplicate(IEnumerable<(int? FabricMaterialId, int? FabricId, int? ColorId)> combinations)
        => combinations
            .GroupBy(c => CombinationKey(c.FabricMaterialId, c.FabricId, c.ColorId))
            .FirstOrDefault(g => g.Count() > 1)?.Key;

    /// <summary>Custom value wins; null falls back to the article default.</summary>
    public static decimal EffectivePrice(decimal? customPrice, decimal articlePrice) => customPrice ?? articlePrice;

    public static decimal? EffectiveDimension(decimal? customValue, decimal? articleValue) => customValue ?? articleValue;
}

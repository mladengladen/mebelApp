using System.Globalization;

namespace Mebel.Application.Features.Catalog;

public static class DimensionFormatter
{
    /// <summary>
    /// "200 x 90 x 80 cm" (width x height x depth). Missing values are skipped; null when no dimension is set.
    /// </summary>
    public static string? Format(decimal? width, decimal? height, decimal? depth)
    {
        var parts = new[] { width, height, depth }
            .Where(v => v is > 0)
            .Select(v => v!.Value.ToString("0.##", CultureInfo.InvariantCulture))
            .ToList();
        return parts.Count == 0 ? null : $"{string.Join(" x ", parts)} cm";
    }
}

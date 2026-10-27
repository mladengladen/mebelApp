namespace Mebel.Application.Features.Pricing;

public static class StockStates
{
    public const string InStock = "InStock";
    public const string LowStock = "LowStock";
    public const string OutOfStock = "OutOfStock";
}

public sealed record StockStateDto(string State, int? StockLeft);

public static class StockStateCalculator
{
    /// <summary>
    /// Stock is no longer tracked: every active variant is orderable, so the state is always InStock
    /// (StockLeft null). Kept in API responses so clients that read stockState keep working.
    /// </summary>
    public static StockStateDto Available { get; } = new(StockStates.InStock, null);

    public static StockStateDto FromStock(int stock, int lowStockThreshold)
    {
        if (stock <= 0)
        {
            return new StockStateDto(StockStates.OutOfStock, 0);
        }

        if (stock <= lowStockThreshold)
        {
            return new StockStateDto(StockStates.LowStock, stock);
        }

        return new StockStateDto(StockStates.InStock, null);
    }

    /// <summary>For article cards: aggregate over orderable variants.</summary>
    public static StockStateDto FromVariantStocks(IEnumerable<int> stocks, int lowStockThreshold)
    {
        var list = stocks.ToList();
        if (list.Count == 0 || list.All(s => s <= 0))
        {
            return new StockStateDto(StockStates.OutOfStock, 0);
        }

        var available = list.Where(s => s > 0).ToList();
        var max = available.Max();
        if (available.Any(s => s > lowStockThreshold))
        {
            return new StockStateDto(StockStates.InStock, null);
        }

        return new StockStateDto(StockStates.LowStock, max);
    }
}

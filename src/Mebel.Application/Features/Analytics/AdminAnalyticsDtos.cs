using Mebel.Application.Features.Pricing;
using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Analytics;

public sealed record DashboardSummaryDto(
    DateOnly StoreDate,
    int OrdersToday,
    decimal RevenueToday,
    int LowStockCount,
    IReadOnlyList<LowStockItemDto> LowStockPreview);

public sealed class AnalysisQuery
{
    public DateOnly? FromDate { get; set; }
    public DateOnly? ToDate { get; set; }
}

public sealed record AnalysisSummaryDto(
    DateOnly FromDate,
    DateOnly ToDate,
    int TotalOrders,
    decimal TotalRevenue,
    int TotalUnitsSold,
    IReadOnlyList<BestSellingArticleDto> BestSellingArticles,
    IReadOnlyList<RevenuePointDto> RevenueOverTime,
    IReadOnlyList<OrdersByStatusDto> OrdersByStatus,
    IReadOnlyList<LowStockItemDto> LowStockItems);

public sealed record BestSellingArticleDto(
    int ArticleId,
    string ArticleName,
    string? ArticleNameEn,
    int QuantitySold,
    decimal Revenue,
    string? ThumbUrl);

public sealed record RevenuePointDto(DateOnly Date, decimal Revenue, int Orders);

public sealed record OrdersByStatusDto(OrderStatus Status, int Count);

public sealed record LowStockItemDto(
    int VariantId,
    int ArticleId,
    string ArticleName,
    string? ArticleNameEn,
    string Sku,
    int Stock,
    StockStateDto StockState);

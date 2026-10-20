using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Analytics;
using Mebel.Application.Features.Pricing;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Analytics;

public sealed class AdminAnalyticsService : IAdminAnalyticsService
{
    private const int LowStockPreviewLimit = 5;
    private const int BestSellersLimit = 20;

    private readonly AppDbContext _db;
    private readonly TimeProvider _clock;
    private readonly AppOptions _app;

    public AdminAnalyticsService(
        AppDbContext db,
        TimeProvider clock,
        IOptions<AppOptions> app)
    {
        _db = db;
        _clock = clock;
        _app = app.Value;
    }

    public async Task<DashboardSummaryDto> GetDashboardAsync(CancellationToken cancellationToken = default)
    {
        var tz = StoreTimeZone.Resolve(_app.StoreTimeZone);
        var today = StoreTimeZone.TodayLocal(_clock, tz);
        var (fromUtc, toUtcExclusive) = AnalyticsDateRange.ToUtcBounds(today, today, tz);
        var threshold = await GetLowStockThresholdAsync(cancellationToken);

        var todayOrders = await _db.Orders.AsNoTracking()
            .Where(o => o.Status != OrderStatus.Canceled
                && o.CreatedAt >= fromUtc
                && o.CreatedAt < toUtcExclusive)
            .Select(o => o.Total)
            .ToListAsync(cancellationToken);

        var lowStock = await LoadLowStockAsync(threshold, cancellationToken);

        return new DashboardSummaryDto(
            today,
            todayOrders.Count,
            todayOrders.Sum(),
            lowStock.Count,
            lowStock.Take(LowStockPreviewLimit).ToList());
    }

    public async Task<AnalysisSummaryDto> GetAnalysisAsync(
        AnalysisQuery query,
        CancellationToken cancellationToken = default)
    {
        var tz = StoreTimeZone.Resolve(_app.StoreTimeZone);
        var today = StoreTimeZone.TodayLocal(_clock, tz);
        var (from, to) = AnalyticsDateRange.Resolve(query.FromDate, query.ToDate, today);
        var (fromUtc, toUtcExclusive) = AnalyticsDateRange.ToUtcBounds(from, to, tz);
        var threshold = await GetLowStockThresholdAsync(cancellationToken);

        var orders = await _db.Orders.AsNoTracking()
            .Where(o => o.CreatedAt >= fromUtc && o.CreatedAt < toUtcExclusive)
            .Select(o => new { o.CreatedAt, o.Total, o.Status })
            .ToListAsync(cancellationToken);

        var nonCanceled = orders.Where(o => o.Status != OrderStatus.Canceled).ToList();

        // Always include every status for a stable UI.
        var ordersByStatus = Enum.GetValues<OrderStatus>()
            .Select(status => new OrdersByStatusDto(status, orders.Count(o => o.Status == status)))
            .OrderBy(x => (byte)x.Status)
            .ToList();

        var revenueByDay = nonCanceled
            .GroupBy(o => StoreTimeZone.ToLocalDate(o.CreatedAt, tz))
            .Select(g => new RevenuePointDto(g.Key, g.Sum(x => x.Total), g.Count()))
            .OrderBy(x => x.Date)
            .ToList();

        // Fill missing days so the chart stays continuous.
        var revenueOverTime = new List<RevenuePointDto>();
        for (var d = from; d <= to; d = d.AddDays(1))
        {
            var hit = revenueByDay.FirstOrDefault(x => x.Date == d);
            revenueOverTime.Add(hit ?? new RevenuePointDto(d, 0m, 0));
        }

        // Best-sellers: group by ArticleId only (SQL-translatable), then join names.
        // Do NOT project nested navigations into the GroupBy key or construct DTOs inside
        // the Select — EF Core on SQL Server fails to translate that shape.
        var bestSellerRows = await _db.OrderItems.AsNoTracking()
            .Where(i => i.Order.Status != OrderStatus.Canceled
                && i.Order.CreatedAt >= fromUtc
                && i.Order.CreatedAt < toUtcExclusive)
            .GroupBy(i => i.Variant.ArticleId)
            .Select(g => new
            {
                ArticleId = g.Key,
                QuantitySold = g.Sum(x => x.Quantity),
                Revenue = g.Sum(x => x.LineTotal),
            })
            .OrderByDescending(x => x.QuantitySold)
            .ThenByDescending(x => x.Revenue)
            .Take(BestSellersLimit)
            .ToListAsync(cancellationToken);

        var bestSellerIds = bestSellerRows.Select(r => r.ArticleId).ToList();
        var articleNameRows = await _db.Articles.AsNoTracking()
            .Where(a => bestSellerIds.Contains(a.Id))
            .Select(a => new { a.Id, a.Name, a.NameEn })
            .ToListAsync(cancellationToken);
        var articleNames = articleNameRows.ToDictionary(
            a => a.Id,
            a => (a.Name, a.NameEn));

        var bestSellers = BestSellerRanking.Map(
            bestSellerRows.Select(r => (r.ArticleId, r.QuantitySold, r.Revenue)),
            articleNames);

        var unitsSold = await _db.OrderItems.AsNoTracking()
            .Where(i => i.Order.Status != OrderStatus.Canceled
                && i.Order.CreatedAt >= fromUtc
                && i.Order.CreatedAt < toUtcExclusive)
            .SumAsync(i => (int?)i.Quantity, cancellationToken) ?? 0;

        var lowStock = await LoadLowStockAsync(threshold, cancellationToken);

        return new AnalysisSummaryDto(
            from,
            to,
            nonCanceled.Count,
            nonCanceled.Sum(o => o.Total),
            unitsSold,
            bestSellers,
            revenueOverTime,
            ordersByStatus,
            lowStock);
    }

    private async Task<IReadOnlyList<LowStockItemDto>> LoadLowStockAsync(
        int threshold,
        CancellationToken cancellationToken)
    {
        var rows = await _db.ArticleVariants.AsNoTracking()
            .Where(v => !v.IsDeleted
                && v.IsActive
                && !v.Article.IsDeleted
                && v.Stock > 0
                && v.Stock <= threshold)
            .OrderBy(v => v.Stock)
            .ThenBy(v => v.Article.Name)
            .Select(v => new
            {
                v.Id,
                v.ArticleId,
                ArticleName = v.Article.Name,
                ArticleNameEn = v.Article.NameEn,
                v.Sku,
                v.Stock,
            })
            .ToListAsync(cancellationToken);

        return rows
            .Select(v => new LowStockItemDto(
                v.Id,
                v.ArticleId,
                v.ArticleName,
                v.ArticleNameEn,
                v.Sku,
                v.Stock,
                StockStateCalculator.FromStock(v.Stock, threshold)))
            .ToList();
    }

    private async Task<int> GetLowStockThresholdAsync(CancellationToken cancellationToken)
    {
        var raw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.LowStockThreshold)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);

        return int.TryParse(raw, out var n) && n >= 0 ? n : 5;
    }
}

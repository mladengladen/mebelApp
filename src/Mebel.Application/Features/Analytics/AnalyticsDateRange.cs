using Mebel.Application.Common.Helpers;

namespace Mebel.Application.Features.Analytics;

/// <summary>Resolves inclusive store-local date ranges for dashboard/analysis.</summary>
public static class AnalyticsDateRange
{
    public const int DefaultLookbackDays = 30;

    public static (DateOnly From, DateOnly To) Resolve(
        DateOnly? fromDate,
        DateOnly? toDate,
        DateOnly todayLocal)
    {
        var to = toDate ?? todayLocal;
        var from = fromDate ?? to.AddDays(-(DefaultLookbackDays - 1));
        if (from > to)
        {
            (from, to) = (to, from);
        }

        return (from, to);
    }

    public static (DateTime FromUtc, DateTime ToUtcExclusive) ToUtcBounds(
        DateOnly from,
        DateOnly to,
        TimeZoneInfo tz)
    {
        var fromUtc = StoreTimeZone.StartOfLocalDayUtc(from, tz);
        var toUtcExclusive = StoreTimeZone.StartOfLocalDayUtc(to.AddDays(1), tz);
        return (fromUtc, toUtcExclusive);
    }
}

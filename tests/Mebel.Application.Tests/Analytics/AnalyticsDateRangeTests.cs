using Mebel.Application.Common.Helpers;
using Mebel.Application.Features.Analytics;
using Xunit;

namespace Mebel.Application.Tests.Analytics;

public sealed class AnalyticsDateRangeTests
{
    [Fact]
    public void Resolve_DefaultsToInclusiveLookbackEndingToday()
    {
        var today = new DateOnly(2026, 10, 19);
        var (from, to) = AnalyticsDateRange.Resolve(null, null, today);

        Assert.Equal(today, to);
        Assert.Equal(today.AddDays(-(AnalyticsDateRange.DefaultLookbackDays - 1)), from);
    }

    [Fact]
    public void Resolve_SwapsInvertedRange()
    {
        var (from, to) = AnalyticsDateRange.Resolve(
            new DateOnly(2026, 10, 20),
            new DateOnly(2026, 10, 10),
            new DateOnly(2026, 10, 19));

        Assert.Equal(new DateOnly(2026, 10, 10), from);
        Assert.Equal(new DateOnly(2026, 10, 20), to);
    }

    [Fact]
    public void ToUtcBounds_UsesStoreLocalMidnightInclusiveEnd()
    {
        var tz = StoreTimeZone.Resolve("Europe/Skopje");
        var (fromUtc, toUtcExclusive) = AnalyticsDateRange.ToUtcBounds(
            new DateOnly(2026, 7, 15),
            new DateOnly(2026, 7, 15),
            tz);

        // Summer: Skopje UTC+2 → local midnight = 22:00 previous day UTC
        Assert.Equal(new DateTime(2026, 7, 14, 22, 0, 0, DateTimeKind.Utc), fromUtc);
        Assert.Equal(new DateTime(2026, 7, 15, 22, 0, 0, DateTimeKind.Utc), toUtcExclusive);
    }

    [Fact]
    public void TodayLocal_UsesStoreZone()
    {
        var tz = StoreTimeZone.Resolve("Europe/Skopje");
        // 2026-07-15 21:30 UTC = 2026-07-15 23:30 Skopje
        var clock = new FakeTimeProvider(new DateTimeOffset(2026, 7, 15, 21, 30, 0, TimeSpan.Zero));
        Assert.Equal(new DateOnly(2026, 7, 15), StoreTimeZone.TodayLocal(clock, tz));

        // 2026-07-15 22:30 UTC = 2026-07-16 00:30 Skopje
        clock = new FakeTimeProvider(new DateTimeOffset(2026, 7, 15, 22, 30, 0, TimeSpan.Zero));
        Assert.Equal(new DateOnly(2026, 7, 16), StoreTimeZone.TodayLocal(clock, tz));
    }

    private sealed class FakeTimeProvider : TimeProvider
    {
        private readonly DateTimeOffset _utcNow;

        public FakeTimeProvider(DateTimeOffset utcNow) => _utcNow = utcNow;

        public override DateTimeOffset GetUtcNow() => _utcNow;
    }
}

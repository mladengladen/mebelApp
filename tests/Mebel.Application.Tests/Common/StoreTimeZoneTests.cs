using Mebel.Application.Common.Helpers;
using Xunit;

namespace Mebel.Application.Tests.Common;

public sealed class StoreTimeZoneTests
{
    [Fact]
    public void StartOfLocalDayUtc_Skopje_Winter_IsUtcMinusOneHour()
    {
        // Europe/Skopje is UTC+1 in winter (e.g. January).
        var tz = StoreTimeZone.Resolve("Europe/Skopje");
        var utc = StoreTimeZone.StartOfLocalDayUtc(new DateOnly(2026, 1, 15), tz);
        Assert.Equal(new DateTime(2026, 1, 14, 23, 0, 0, DateTimeKind.Utc), utc);
    }

    [Fact]
    public void StartOfLocalDayUtc_Skopje_Summer_IsUtcMinusTwoHours()
    {
        // Europe/Skopje is UTC+2 in summer (e.g. July).
        var tz = StoreTimeZone.Resolve("Europe/Skopje");
        var utc = StoreTimeZone.StartOfLocalDayUtc(new DateOnly(2026, 7, 15), tz);
        Assert.Equal(new DateOnly(2026, 7, 15), StoreTimeZone.ToLocalDate(utc, tz));
        Assert.Equal(new DateTime(2026, 7, 14, 22, 0, 0, DateTimeKind.Utc), utc);
    }
}

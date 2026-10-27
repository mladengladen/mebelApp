using Mebel.Application.Features.Catalog.Admin;
using Xunit;

namespace Mebel.Application.Tests.Catalog;

public sealed class PromotionConflictOverlapTests
{
    [Fact]
    public void TwoPermanent_Overlap()
    {
        Assert.True(PromotionOverlapRules.Overlaps(false, null, null, false, null, null));
    }

    [Fact]
    public void LimitedNonOverlappingRanges_DoNotOverlap()
    {
        var aStart = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var aEnd = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc);
        var bStart = new DateTime(2026, 1, 11, 0, 0, 0, DateTimeKind.Utc);
        var bEnd = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc);
        Assert.False(PromotionOverlapRules.Overlaps(true, aStart, aEnd, true, bStart, bEnd));
    }

    [Fact]
    public void LimitedOverlappingRanges_Overlap()
    {
        var aStart = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var aEnd = new DateTime(2026, 1, 15, 0, 0, 0, DateTimeKind.Utc);
        var bStart = new DateTime(2026, 1, 10, 0, 0, 0, DateTimeKind.Utc);
        var bEnd = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc);
        Assert.True(PromotionOverlapRules.Overlaps(true, aStart, aEnd, true, bStart, bEnd));
    }

    [Fact]
    public void PermanentVsLimited_Overlap()
    {
        var bStart = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var bEnd = new DateTime(2026, 1, 20, 0, 0, 0, DateTimeKind.Utc);
        Assert.True(PromotionOverlapRules.Overlaps(false, null, null, true, bStart, bEnd));
    }
}

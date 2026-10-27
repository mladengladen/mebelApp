using Mebel.Application.Features.Returns;
using Mebel.Domain.Enums;
using Xunit;

namespace Mebel.Application.Tests.Returns;

public sealed class ReturnEligibilityTests
{
    [Fact]
    public void WithinWindow_InclusiveDaysFromCompletionDate()
    {
        var completed = new DateTime(2026, 1, 1, 15, 0, 0, DateTimeKind.Utc);
        var now = new DateTime(2026, 1, 14, 12, 0, 0, DateTimeKind.Utc);
        Assert.True(ReturnEligibility.IsWithinWindow(completed, returnWindowDays: 14, now));
    }

    [Fact]
    public void OutsideWindow_AfterDeadline()
    {
        var completed = new DateTime(2026, 1, 1, 15, 0, 0, DateTimeKind.Utc);
        // deadline = 2026-01-01 date + 15 days = 2026-01-16 00:00
        var now = new DateTime(2026, 1, 16, 0, 0, 0, DateTimeKind.Utc);
        Assert.False(ReturnEligibility.IsWithinWindow(completed, returnWindowDays: 14, now));
    }

    [Fact]
    public void AvailableQuantity_IgnoresRejectedViaCallerSum()
    {
        Assert.Equal(2, ReturnEligibility.AvailableQuantity(5, alreadyRequestedNonRejected: 3));
        Assert.Equal(0, ReturnEligibility.AvailableQuantity(2, alreadyRequestedNonRejected: 5));
    }

    [Fact]
    public void Rejected_DoesNotCountAgainstQuota()
    {
        Assert.False(ReturnEligibility.CountsAgainstQuota(ReturnRequestStatus.Rejected));
        Assert.True(ReturnEligibility.CountsAgainstQuota(ReturnRequestStatus.Pending));
        Assert.True(ReturnEligibility.CountsAgainstQuota(ReturnRequestStatus.Approved));
    }
}

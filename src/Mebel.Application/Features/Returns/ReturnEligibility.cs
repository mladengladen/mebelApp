using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Returns;

/// <summary>Pure eligibility helpers for return requests (window + remaining qty).</summary>
public static class ReturnEligibility
{
    public static bool IsWithinWindow(DateTime completedAtUtc, int returnWindowDays, DateTime nowUtc)
    {
        if (returnWindowDays < 0)
        {
            return false;
        }

        var deadline = completedAtUtc.Date.AddDays(returnWindowDays + 1);
        return nowUtc < deadline;
    }

    public static int AvailableQuantity(int orderedQuantity, int alreadyRequestedNonRejected)
        => Math.Max(0, orderedQuantity - alreadyRequestedNonRejected);

    public static bool CountsAgainstQuota(ReturnRequestStatus status)
        => status != ReturnRequestStatus.Rejected;
}

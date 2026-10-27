namespace Mebel.Application.Features.Analytics;

public interface IAdminAnalyticsService
{
    Task<DashboardSummaryDto> GetDashboardAsync(CancellationToken cancellationToken = default);

    Task<AnalysisSummaryDto> GetAnalysisAsync(
        AnalysisQuery query,
        CancellationToken cancellationToken = default);
}

using Mebel.Application.Features.Analytics;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class AnalyticsController : AdminApiControllerBase
{
    private readonly IAdminAnalyticsService _analytics;

    public AnalyticsController(IAdminAnalyticsService analytics) => _analytics = analytics;

    [HttpGet("dashboard")]
    [ProducesResponseType(typeof(DashboardSummaryDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<DashboardSummaryDto>> Dashboard(CancellationToken cancellationToken)
        => Ok(await _analytics.GetDashboardAsync(cancellationToken));

    [HttpGet]
    [ProducesResponseType(typeof(AnalysisSummaryDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AnalysisSummaryDto>> Analysis(
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        CancellationToken cancellationToken)
    {
        var result = await _analytics.GetAnalysisAsync(
            new AnalysisQuery { FromDate = fromDate, ToDate = toDate },
            cancellationToken);
        return Ok(result);
    }
}

using Mebel.Application.Features.Users;
using Microsoft.Extensions.Logging;

namespace Mebel.Infrastructure.BackgroundJobs;

/// <summary>Thin Hangfire job — purges expired tokens and guest sessions via Application cleanup.</summary>
public sealed class CleanupJob
{
    private readonly ICleanupService _cleanup;
    private readonly ILogger<CleanupJob> _logger;

    public CleanupJob(ICleanupService cleanup, ILogger<CleanupJob> logger)
    {
        _cleanup = cleanup;
        _logger = logger;
    }

    public async Task ExecuteAsync(CancellationToken cancellationToken)
    {
        await _cleanup.CleanupExpiredAsync(cancellationToken);
        _logger.LogInformation("CleanupJob finished: expired tokens and guest sessions purged.");
    }
}

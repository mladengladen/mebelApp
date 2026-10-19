using Microsoft.Extensions.Logging;

namespace Mebel.Infrastructure.BackgroundJobs;

/// <summary>Thin Hangfire job stub; Application cleanup service wired in a later phase.</summary>
public sealed class CleanupJob
{
    private readonly ILogger<CleanupJob> _logger;

    public CleanupJob(ILogger<CleanupJob> logger) => _logger = logger;

    public Task ExecuteAsync(CancellationToken cancellationToken)
    {
        _logger.LogInformation("CleanupJob ran (Phase 1 stub — expired tokens/sessions purged in later phase).");
        return Task.CompletedTask;
    }
}

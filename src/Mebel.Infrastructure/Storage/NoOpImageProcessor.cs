using Mebel.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;

namespace Mebel.Infrastructure.Storage;

/// <summary>Phase 1 placeholder; real WebP generation lands in Catalog.</summary>
public sealed class NoOpImageProcessor : IImageProcessor
{
    private readonly ILogger<NoOpImageProcessor> _logger;

    public NoOpImageProcessor(ILogger<NoOpImageProcessor> logger) => _logger = logger;

    public Task ProcessArticleImageAsync(Stream source, string basePathWithoutExtension, CancellationToken cancellationToken = default)
    {
        _logger.LogDebug("IImageProcessor stub called for {Path}", basePathWithoutExtension);
        return Task.CompletedTask;
    }
}

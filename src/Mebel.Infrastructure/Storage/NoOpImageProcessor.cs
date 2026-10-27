using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Storage;

/// <summary>Placeholder processor (tests/dev): writes nothing and reports the full article size.</summary>
public sealed class NoOpImageProcessor : IImageProcessor
{
    private readonly ILogger<NoOpImageProcessor> _logger;
    private readonly ImageOptions _options;

    public NoOpImageProcessor(ILogger<NoOpImageProcessor> logger, IOptions<ImageOptions> options)
    {
        _logger = logger;
        _options = options.Value;
    }

    public Task<ImageDimensions> ReadDimensionsAsync(byte[] source, CancellationToken cancellationToken = default)
        => Task.FromResult(new ImageDimensions(_options.FullWidth, _options.FullHeight));

    public Task ProcessArticleImageAsync(Stream source, string basePathWithoutExtension, CancellationToken cancellationToken = default)
    {
        _logger.LogDebug("IImageProcessor stub called for {Path}", basePathWithoutExtension);
        return Task.CompletedTask;
    }

    public Task ProcessBannerImageAsync(Stream source, string relativePath, CancellationToken cancellationToken = default)
    {
        _logger.LogDebug("IImageProcessor stub called for banner {Path}", relativePath);
        return Task.CompletedTask;
    }

    public Task ProcessFabricImageAsync(Stream source, string relativePath, CancellationToken cancellationToken = default)
    {
        _logger.LogDebug("IImageProcessor stub called for fabric {Path}", relativePath);
        return Task.CompletedTask;
    }
}

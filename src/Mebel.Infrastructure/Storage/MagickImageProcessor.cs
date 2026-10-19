using ImageMagick;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Storage;

/// <summary>WebP thumbnail/card/full generation via Magick.NET (Apache-2.0).</summary>
public sealed class MagickImageProcessor : IImageProcessor
{
    private readonly IFileStorage _storage;
    private readonly ImageOptions _options;
    private readonly ILogger<MagickImageProcessor> _logger;

    public MagickImageProcessor(
        IFileStorage storage,
        IOptions<ImageOptions> options,
        ILogger<MagickImageProcessor> logger)
    {
        _storage = storage;
        _options = options.Value;
        _logger = logger;
    }

    public async Task ProcessArticleImageAsync(Stream source, string basePathWithoutExtension, CancellationToken cancellationToken = default)
    {
        var basePath = basePathWithoutExtension.Replace('\\', '/').TrimStart('/');
        await using var ms = new MemoryStream();
        await source.CopyToAsync(ms, cancellationToken);
        var bytes = ms.ToArray();

        await SaveVersionAsync(bytes, $"{basePath}-thumb.webp", _options.ThumbnailMaxWidth, cancellationToken);
        await SaveVersionAsync(bytes, $"{basePath}-card.webp", _options.CardMaxWidth, cancellationToken);
        await SaveVersionAsync(bytes, $"{basePath}-full.webp", _options.FullMaxWidth, cancellationToken);
        _logger.LogInformation("Generated WebP versions for {BasePath}", basePath);
    }

    private async Task SaveVersionAsync(byte[] sourceBytes, string relativePath, int maxWidth, CancellationToken cancellationToken)
    {
        using var image = new MagickImage(sourceBytes);
        if (image.Width > (uint)maxWidth)
        {
            image.Resize(new MagickGeometry((uint)maxWidth, 0) { IgnoreAspectRatio = false });
        }

        image.Format = MagickFormat.WebP;
        image.Quality = (uint)_options.WebpQuality;
        await using var output = new MemoryStream();
        await image.WriteAsync(output, cancellationToken);
        output.Position = 0;
        await _storage.SaveAsync(output, relativePath, cancellationToken);
    }
}

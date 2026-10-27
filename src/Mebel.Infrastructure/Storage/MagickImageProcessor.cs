using ImageMagick;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Catalog;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Storage;

/// <summary>Fixed-size WebP generation via Magick.NET (Apache-2.0).</summary>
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

    public Task<ImageDimensions> ReadDimensionsAsync(byte[] source, CancellationToken cancellationToken = default)
    {
        try
        {
            using var image = new MagickImage(source);
            image.AutoOrient();
            return Task.FromResult(new ImageDimensions((int)image.Width, (int)image.Height));
        }
        catch (MagickException)
        {
            throw new BusinessException(CatalogErrorCodes.InvalidImage, "The file is not a valid image.", 400);
        }
    }

    public async Task ProcessArticleImageAsync(Stream source, string basePathWithoutExtension, CancellationToken cancellationToken = default)
    {
        var basePath = basePathWithoutExtension.Replace('\\', '/').TrimStart('/');
        var bytes = await ReadAllAsync(source, cancellationToken);

        await SaveVersionAsync(bytes, $"{basePath}-thumb.webp", _options.ThumbnailWidth, _options.ThumbnailHeight, cancellationToken);
        await SaveVersionAsync(bytes, $"{basePath}-card.webp", _options.CardWidth, _options.CardHeight, cancellationToken);
        await SaveVersionAsync(bytes, $"{basePath}-full.webp", _options.FullWidth, _options.FullHeight, cancellationToken);
        _logger.LogInformation("Generated WebP versions for {BasePath}", basePath);
    }

    public async Task ProcessBannerImageAsync(Stream source, string relativePath, CancellationToken cancellationToken = default)
    {
        var bytes = await ReadAllAsync(source, cancellationToken);
        await SaveVersionAsync(
            bytes,
            relativePath.Replace('\\', '/').TrimStart('/'),
            _options.BannerWidth,
            _options.BannerHeight,
            cancellationToken);
    }

    public async Task ProcessFabricImageAsync(Stream source, string relativePath, CancellationToken cancellationToken = default)
    {
        var bytes = await ReadAllAsync(source, cancellationToken);
        var size = Math.Max(64, _options.FabricSwatchSize);
        await SaveVersionAsync(
            bytes,
            relativePath.Replace('\\', '/').TrimStart('/'),
            size,
            size,
            cancellationToken);
        _logger.LogInformation("Generated fabric swatch {Path}", relativePath);
    }

    private static async Task<byte[]> ReadAllAsync(Stream source, CancellationToken cancellationToken)
    {
        await using var ms = new MemoryStream();
        await source.CopyToAsync(ms, cancellationToken);
        return ms.ToArray();
    }

    private async Task SaveVersionAsync(byte[] sourceBytes, string relativePath, int width, int height, CancellationToken cancellationToken)
    {
        using var image = new MagickImage(sourceBytes);
        image.AutoOrient();
        image.Strip();
        image.Resize(new MagickGeometry((uint)width, (uint)height) { IgnoreAspectRatio = true });
        image.Format = MagickFormat.WebP;
        image.Quality = (uint)_options.WebpQuality;
        await using var output = new MemoryStream();
        await image.WriteAsync(output, cancellationToken);
        output.Position = 0;
        await _storage.SaveAsync(output, relativePath, cancellationToken);
    }
}

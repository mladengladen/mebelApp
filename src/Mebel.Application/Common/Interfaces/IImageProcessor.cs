namespace Mebel.Application.Common.Interfaces;

public readonly record struct ImageDimensions(int Width, int Height);

/// <summary>Reads and generates the fixed-size WebP versions of catalog images.</summary>
public interface IImageProcessor
{
    /// <summary>Reads the (EXIF-oriented) pixel size. Throws a BusinessException(InvalidImage) when unreadable.</summary>
    Task<ImageDimensions> ReadDimensionsAsync(byte[] source, CancellationToken cancellationToken = default);

    /// <summary>Writes {base}-thumb.webp, {base}-card.webp and {base}-full.webp at the fixed article sizes.</summary>
    Task ProcessArticleImageAsync(Stream source, string basePathWithoutExtension, CancellationToken cancellationToken = default);

    /// <summary>Writes a single fixed-size banner WebP to <paramref name="relativePath"/>.</summary>
    Task ProcessBannerImageAsync(Stream source, string relativePath, CancellationToken cancellationToken = default);

    /// <summary>Writes a single square fabric-swatch WebP to <paramref name="relativePath"/> (e.g. fabrics/fabric-3.webp).</summary>
    Task ProcessFabricImageAsync(Stream source, string relativePath, CancellationToken cancellationToken = default);
}

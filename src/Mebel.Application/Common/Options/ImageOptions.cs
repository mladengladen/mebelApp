namespace Mebel.Application.Common.Options;

/// <summary>
/// Fixed output sizes for catalog images. Article images must be 3:2 (thumb 300x200, card 600x400,
/// full 1800x1200); promotion banners must be 3:1 (1800x600). Uploads are validated against the ratio
/// (within <see cref="AspectTolerance"/>) and then re-encoded to the exact sizes as WebP.
/// </summary>
public sealed class ImageOptions
{
    public const string SectionName = "Images";

    public int ThumbnailWidth { get; set; } = 300;
    public int ThumbnailHeight { get; set; } = 200;
    public int CardWidth { get; set; } = 600;
    public int CardHeight { get; set; } = 400;
    public int FullWidth { get; set; } = 1800;
    public int FullHeight { get; set; } = 1200;

    /// <summary>Required article image aspect ratio (width:height).</summary>
    public int ArticleRatioWidth { get; set; } = 3;
    public int ArticleRatioHeight { get; set; } = 2;

    /// <summary>Promotion banner output size; its ratio (3:1) is also the required upload ratio.</summary>
    public int BannerWidth { get; set; } = 1800;
    public int BannerHeight { get; set; } = 600;

    /// <summary>Fabric swatch output size (square). Upload aspect is not enforced beyond being a valid image.</summary>
    public int FabricSwatchSize { get; set; } = 256;

    /// <summary>Relative tolerance on the aspect ratio (0.02 = 2%).</summary>
    public double AspectTolerance { get; set; } = 0.02;

    public int WebpQuality { get; set; } = 80;
    public long MaxUploadBytes { get; set; } = 5_000_000;
}

namespace Mebel.Application.Common.Options;

/// <summary>
/// Image processing versions (used in Catalog). Banner upload validation uses BannerWidth x BannerHeight (1600x900).
/// </summary>
public sealed class ImageOptions
{
    public const string SectionName = "Images";

    public int ThumbnailMaxWidth { get; set; } = 200;
    public int CardMaxWidth { get; set; } = 600;
    public int FullMaxWidth { get; set; } = 1600;
    public int WebpQuality { get; set; } = 80;
    public int BannerWidth { get; set; } = 1600;
    public int BannerHeight { get; set; } = 900;
    public long MaxUploadBytes { get; set; } = 5_000_000;
}

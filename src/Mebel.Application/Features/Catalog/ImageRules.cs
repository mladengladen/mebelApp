using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;

namespace Mebel.Application.Features.Catalog;

/// <summary>Upload rules for catalog images: aspect ratio (articles 3:2, banners 3:1) and minimum size.</summary>
public static class ImageRules
{
    public static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];

    public static void EnsureAllowedExtension(string fileName)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(ext))
        {
            throw new BusinessException(CatalogErrorCodes.InvalidImage, "Unsupported image type.", 400);
        }
    }

    public static void EnsureArticleImage(ImageDimensions size, ImageOptions options)
        => Ensure(size, options.ArticleRatioWidth, options.ArticleRatioHeight, options.CardWidth, options.CardHeight, options.AspectTolerance);

    /// <summary>Banners may be smaller than the output size, but not smaller than half of it.</summary>
    public static void EnsureBannerImage(ImageDimensions size, ImageOptions options)
        => Ensure(size, options.BannerWidth, options.BannerHeight, options.BannerWidth / 2, options.BannerHeight / 2, options.AspectTolerance);

    private static void Ensure(ImageDimensions size, int ratioW, int ratioH, int minWidth, int minHeight, double tolerance)
    {
        var expected = (double)ratioW / ratioH;
        var actual = size.Height == 0 ? 0 : (double)size.Width / size.Height;
        if (Math.Abs(actual - expected) / expected > tolerance)
        {
            var g = Gcd(ratioW, ratioH);
            throw new BusinessException(
                CatalogErrorCodes.InvalidImageRatio,
                $"Image must have a {ratioW / g}:{ratioH / g} aspect ratio.",
                400,
                new { expectedRatio = $"{ratioW / g}:{ratioH / g}", width = size.Width, height = size.Height });
        }

        if (size.Width < minWidth || size.Height < minHeight)
        {
            throw new BusinessException(
                CatalogErrorCodes.ImageTooSmall,
                $"Image must be at least {minWidth}x{minHeight} pixels.",
                400,
                new { minWidth, minHeight, width = size.Width, height = size.Height });
        }
    }

    private static int Gcd(int a, int b) => b == 0 ? a : Gcd(b, a % b);
}

using Mebel.Application.Features.Catalog.Dtos;

namespace Mebel.Application.Features.Catalog;

public static class ImageUrlBuilder
{
    /// <summary>
    /// ImgPath stores the base path without extension (e.g. articles/abc123).
    /// Versions: {base}-thumb.webp, {base}-card.webp, {base}-full.webp.
    /// </summary>
    public static ImageUrlsDto FromBasePath(string? imgPath)
    {
        if (string.IsNullOrWhiteSpace(imgPath))
        {
            return new ImageUrlsDto(null, null, null);
        }

        var basePath = imgPath.Trim().TrimStart('/').Replace('\\', '/');
        // Strip extension if a legacy full filename was stored.
        if (basePath.EndsWith(".webp", StringComparison.OrdinalIgnoreCase)
            || basePath.EndsWith(".jpg", StringComparison.OrdinalIgnoreCase)
            || basePath.EndsWith(".jpeg", StringComparison.OrdinalIgnoreCase)
            || basePath.EndsWith(".png", StringComparison.OrdinalIgnoreCase))
        {
            basePath = Path.ChangeExtension(basePath, null)!.Replace('\\', '/');
        }

        return new ImageUrlsDto(
            $"/media/{basePath}-thumb.webp",
            $"/media/{basePath}-card.webp",
            $"/media/{basePath}-full.webp");
    }
}

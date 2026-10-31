using Mebel.Application.Features.Catalog;

namespace Mebel.Application.Features.Analytics;

/// <summary>
/// Maps server-side ArticleId aggregates + article name lookup into DTOs.
/// Kept separate so ranking stays testable without EF translation concerns.
/// </summary>
public static class BestSellerRanking
{
    public static IReadOnlyList<BestSellingArticleDto> Map(
        IEnumerable<(int ArticleId, int QuantitySold, decimal Revenue)> aggregates,
        IReadOnlyDictionary<int, (string Name, string? NameEn, string? ImgPath)> articles)
    {
        return aggregates
            .Select(a =>
            {
                articles.TryGetValue(a.ArticleId, out var meta);
                var thumb = ImageUrlBuilder.FromBasePath(meta.ImgPath).Thumbnail;
                return new BestSellingArticleDto(
                    a.ArticleId,
                    meta.Name ?? string.Empty,
                    meta.NameEn,
                    a.QuantitySold,
                    a.Revenue,
                    thumb);
            })
            .ToList();
    }
}

using Mebel.Application.Features.Analytics;
using Xunit;

namespace Mebel.Application.Tests.Analytics;

public sealed class BestSellerRankingTests
{
    [Fact]
    public void Map_JoinsNamesOntoArticleIdAggregates_InInputOrder()
    {
        // Mirrors the translation-safe service shape: GroupBy(ArticleId) + Sum in SQL,
        // then map names in memory (not GroupBy nested navigations into a DTO ctor).
        var aggregates = new[]
        {
            (ArticleId: 2, QuantitySold: 10, Revenue: 5000m),
            (ArticleId: 1, QuantitySold: 3, Revenue: 900m),
        };
        var articles = new Dictionary<int, (string Name, string? NameEn, string? ImgPath)>
        {
            [1] = ("Стол", "Chair", "articles/chair"),
            [2] = ("Кауч", "Sofa", null),
        };

        var result = BestSellerRanking.Map(aggregates, articles);

        Assert.Equal(2, result.Count);
        Assert.Equal(2, result[0].ArticleId);
        Assert.Equal("Кауч", result[0].ArticleName);
        Assert.Equal("Sofa", result[0].ArticleNameEn);
        Assert.Null(result[0].ThumbUrl);
        Assert.Equal(10, result[0].QuantitySold);
        Assert.Equal(5000m, result[0].Revenue);
        Assert.Equal("Стол", result[1].ArticleName);
        Assert.Equal("Chair", result[1].ArticleNameEn);
        Assert.Equal("/media/articles/chair-thumb.webp", result[1].ThumbUrl);
    }

    [Fact]
    public void Map_MissingArticle_UsesEmptyName()
    {
        var result = BestSellerRanking.Map(
            [(ArticleId: 99, QuantitySold: 1, Revenue: 10m)],
            new Dictionary<int, (string Name, string? NameEn, string? ImgPath)>());

        Assert.Single(result);
        Assert.Equal(string.Empty, result[0].ArticleName);
        Assert.Null(result[0].ArticleNameEn);
        Assert.Null(result[0].ThumbUrl);
    }
}

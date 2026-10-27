using Mebel.Application.Features.Catalog.Dtos;

namespace Mebel.Application.Features.Catalog;

public interface ICatalogService
{
    Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(string language, CancellationToken cancellationToken = default);

    /// <summary>Filter values present on active articles; scoped to the category (and its subcategories) when given.</summary>
    Task<FilterOptionsDto> GetFilterOptionsAsync(string? categorySlug, string language, CancellationToken cancellationToken = default);

    Task<PagedArticlesDto> GetArticlesAsync(ArticleListQuery query, CancellationToken cancellationToken = default);

    Task<ArticleDetailsDto?> GetArticleBySlugAsync(string slug, string language, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<BannerDto>> GetBannersAsync(string language, CancellationToken cancellationToken = default);

    /// <summary>Typeahead: articles and categories whose MK or EN name contains the query.</summary>
    Task<SuggestResultDto> SuggestAsync(string query, string language, CancellationToken cancellationToken = default);
}

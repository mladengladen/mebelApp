using Mebel.Application.Features.Catalog.Dtos;

namespace Mebel.Application.Features.Catalog;

public interface ICatalogService
{
    Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(string language, CancellationToken cancellationToken = default);

    Task<FilterOptionsDto> GetFilterOptionsAsync(string language, CancellationToken cancellationToken = default);

    Task<PagedArticlesDto> GetArticlesAsync(ArticleListQuery query, CancellationToken cancellationToken = default);

    Task<ArticleDetailsDto?> GetArticleBySlugAsync(string slug, string language, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<BannerDto>> GetBannersAsync(string language, CancellationToken cancellationToken = default);
}

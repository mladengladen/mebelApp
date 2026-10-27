using Mebel.Application.Common.Options;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Dtos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/articles")]
public sealed class ArticlesController : ControllerBase
{
    private readonly ICatalogService _catalog;
    private readonly PagingOptions _paging;

    public ArticlesController(ICatalogService catalog, IOptions<PagingOptions> paging)
    {
        _catalog = catalog;
        _paging = paging.Value;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedArticlesDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedArticlesDto>> List(
        [FromQuery] string? category,
        [FromQuery] string? search,
        [FromQuery] decimal? minPrice,
        [FromQuery] decimal? maxPrice,
        [FromQuery] int[]? colorIds,
        [FromQuery] int[]? materialIds,
        [FromQuery] int[]? fabricMaterialIds,
        [FromQuery] int[]? fabricIds,
        [FromQuery] decimal? minWidth,
        [FromQuery] decimal? maxWidth,
        [FromQuery] decimal? minHeight,
        [FromQuery] decimal? maxHeight,
        [FromQuery] decimal? minDepth,
        [FromQuery] decimal? maxDepth,
        [FromQuery] bool? inStock,
        [FromQuery] string? sort,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 0,
        CancellationToken cancellationToken = default)
    {
        var lang = Request.Headers.AcceptLanguage.ToString();
        var result = await _catalog.GetArticlesAsync(
            new ArticleListQuery(
                category,
                search,
                minPrice,
                maxPrice,
                colorIds,
                materialIds,
                fabricMaterialIds,
                fabricIds,
                minWidth,
                maxWidth,
                minHeight,
                maxHeight,
                minDepth,
                maxDepth,
                inStock,
                sort ?? "newest",
                page,
                pageSize <= 0 ? _paging.DefaultPageSize : pageSize,
                lang),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("{slug}")]
    [ProducesResponseType(typeof(ArticleDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ArticleDetailsDto>> Details(string slug, CancellationToken cancellationToken)
    {
        var lang = Request.Headers.AcceptLanguage.ToString();
        var article = await _catalog.GetArticleBySlugAsync(slug, lang, cancellationToken);
        return article is null ? NotFound() : Ok(article);
    }
}

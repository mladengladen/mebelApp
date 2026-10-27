using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Dtos;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/filter-options")]
public sealed class FilterOptionsController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public FilterOptionsController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet]
    [ProducesResponseType(typeof(FilterOptionsDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<FilterOptionsDto>> Get(
        [FromQuery] string? categorySlug,
        CancellationToken cancellationToken)
    {
        var lang = Request.Headers.AcceptLanguage.ToString();
        return Ok(await _catalog.GetFilterOptionsAsync(categorySlug, lang, cancellationToken));
    }
}

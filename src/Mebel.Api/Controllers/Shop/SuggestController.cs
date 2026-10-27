using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Dtos;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/catalog/suggest")]
public sealed class SuggestController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public SuggestController(ICatalogService catalog) => _catalog = catalog;

    /// <summary>Typeahead for the search box: up to 6 articles and 4 categories matching the MK/EN name.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(SuggestResultDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<SuggestResultDto>> Get([FromQuery] string? q, CancellationToken cancellationToken)
    {
        var lang = Request.Headers.AcceptLanguage.ToString();
        return Ok(await _catalog.SuggestAsync(q ?? string.Empty, lang, cancellationToken));
    }
}

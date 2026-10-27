using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Dtos;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/categories")]
public sealed class CategoriesController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public CategoriesController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CategoryDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> List(CancellationToken cancellationToken)
    {
        var lang = Request.Headers.AcceptLanguage.ToString();
        return Ok(await _catalog.GetCategoriesAsync(lang, cancellationToken));
    }
}

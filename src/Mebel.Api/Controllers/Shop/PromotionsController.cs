using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Catalog.Dtos;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/promotions")]
public sealed class PromotionsController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public PromotionsController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet("banners")]
    [ProducesResponseType(typeof(IReadOnlyList<BannerDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<BannerDto>>> Banners(CancellationToken cancellationToken)
    {
        var lang = Request.Headers.AcceptLanguage.ToString();
        return Ok(await _catalog.GetBannersAsync(lang, cancellationToken));
    }
}

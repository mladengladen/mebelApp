using Mebel.Application.Features.Seo;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[AllowAnonymous]
public sealed class SitemapController : ControllerBase
{
    private readonly ISitemapService _seo;

    public SitemapController(ISitemapService seo) => _seo = seo;

    [HttpGet("/sitemap.xml")]
    [Produces("application/xml")]
    public async Task<IActionResult> Sitemap(CancellationToken cancellationToken)
    {
        var xml = await _seo.BuildSitemapXmlAsync(cancellationToken);
        return Content(xml, "application/xml; charset=utf-8");
    }

    [HttpGet("/robots.txt")]
    [Produces("text/plain")]
    public IActionResult Robots()
        => Content(_seo.BuildRobotsTxt(), "text/plain; charset=utf-8");
}

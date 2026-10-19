using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Options;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Mebel.Api.Controllers.Admin;

[ApiController]
[Authorize(Roles = Roles.Admin)]
[Route("api/admin/hangfire-session")]
public sealed class AdminHangfireSessionController : ControllerBase
{
    private readonly HangfireOptions _options;

    public AdminHangfireSessionController(IOptions<HangfireOptions> options) => _options = options.Value;

    [HttpPost]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public IActionResult CreateSession()
    {
        if (!_options.DashboardEnabled)
        {
            return NotFound();
        }

        Response.Cookies.Append(
            CookieNames.HangfireAdmin,
            "admin",
            new CookieOptions
            {
                HttpOnly = true,
                // SameAsRequest: Secure on HTTPS, still settable on local HTTP.
                Secure = Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Path = "/hangfire",
                MaxAge = TimeSpan.FromMinutes(_options.DashboardCookieMinutes)
            });

        return NoContent();
    }
}

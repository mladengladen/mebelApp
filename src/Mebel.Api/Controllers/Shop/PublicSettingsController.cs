using Mebel.Application.Features.Settings;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/public-settings")]
public sealed class PublicSettingsController : ControllerBase
{
    private readonly IPublicSettingsService _settings;

    public PublicSettingsController(IPublicSettingsService settings) => _settings = settings;

    [HttpGet]
    [ProducesResponseType(typeof(PublicSettingsResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<PublicSettingsResponse>> Get(CancellationToken cancellationToken)
        => Ok(await _settings.GetAsync(cancellationToken));
}

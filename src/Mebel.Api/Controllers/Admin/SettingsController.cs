using FluentValidation;
using Mebel.Application.Features.Settings;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class SettingsController : AdminApiControllerBase
{
    private readonly IAdminSettingsService _settings;
    private readonly IValidator<UpdateAdminSettingsRequest> _validator;

    public SettingsController(IAdminSettingsService settings, IValidator<UpdateAdminSettingsRequest> validator)
    {
        _settings = settings;
        _validator = validator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(AdminSettingsResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminSettingsResponse>> Get(CancellationToken cancellationToken)
        => Ok(await _settings.GetAsync(cancellationToken));

    [HttpPut]
    [ProducesResponseType(typeof(AdminSettingsResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminSettingsResponse>> Update(
        [FromBody] UpdateAdminSettingsRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _settings.UpdateAsync(request, cancellationToken));
    }
}

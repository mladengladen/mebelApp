using System.Security.Claims;
using FluentValidation;
using Mebel.Application.Features.Auth;
using Mebel.Application.Features.Auth.Dtos;
using Mebel.Application.Features.Profile;
using Mebel.Application.Features.Profile.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Authorize]
[Route("api/profile")]
public sealed class ProfileController : ControllerBase
{
    private readonly IProfileService _profile;
    private readonly IAuthService _auth;
    private readonly IValidator<UpdateProfileRequest> _validator;
    private readonly IValidator<ChangePasswordRequest> _passwordValidator;

    public ProfileController(
        IProfileService profile,
        IAuthService auth,
        IValidator<UpdateProfileRequest> validator,
        IValidator<ChangePasswordRequest> passwordValidator)
    {
        _profile = profile;
        _auth = auth;
        _validator = validator;
        _passwordValidator = passwordValidator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(ProfileResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<ProfileResponse>> Get(CancellationToken cancellationToken)
        => Ok(await _profile.GetAsync(CurrentUserId(), cancellationToken));

    [HttpPut]
    [ProducesResponseType(typeof(ProfileResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<ProfileResponse>> Update([FromBody] UpdateProfileRequest request, CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _profile.UpdateAsync(CurrentUserId(), request, cancellationToken));
    }

    [HttpPost("change-password")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        await _passwordValidator.ValidateAndThrowAsync(request, cancellationToken);
        await _auth.ChangePasswordAsync(CurrentUserId(), request, cancellationToken);
        return NoContent();
    }

    private int CurrentUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}

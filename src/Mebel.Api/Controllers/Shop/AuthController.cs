using FluentValidation;
using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Auth;
using Mebel.Application.Features.Auth.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IAuthService _auth;
    private readonly JwtOptions _jwt;
    private readonly AppOptions _app;
    private readonly IValidator<RegisterRequest> _registerValidator;
    private readonly IValidator<LoginRequest> _loginValidator;
    private readonly IValidator<ResetPasswordRequest> _resetValidator;
    private readonly IValidator<ForgotPasswordRequest> _forgotValidator;
    private readonly IValidator<ChangePasswordRequest> _changePasswordValidator;

    public AuthController(
        IAuthService auth,
        IOptions<JwtOptions> jwt,
        IOptions<AppOptions> app,
        IValidator<RegisterRequest> registerValidator,
        IValidator<LoginRequest> loginValidator,
        IValidator<ResetPasswordRequest> resetValidator,
        IValidator<ForgotPasswordRequest> forgotValidator,
        IValidator<ChangePasswordRequest> changePasswordValidator)
    {
        _auth = auth;
        _jwt = jwt.Value;
        _app = app.Value;
        _registerValidator = registerValidator;
        _loginValidator = loginValidator;
        _resetValidator = resetValidator;
        _forgotValidator = forgotValidator;
        _changePasswordValidator = changePasswordValidator;
    }

    [HttpPost("register")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken cancellationToken)
    {
        await _registerValidator.ValidateAndThrowAsync(request, cancellationToken);
        await _auth.RegisterAsync(request, cancellationToken);
        return NoContent();
    }

    /// <summary>
    /// Optional API-host deep link (e.g. http://localhost:5080/api/auth/verify-email?token=…).
    /// Verification emails use the SPA route instead — do not put Vite-origin /api/… in emails.
    /// </summary>
    [HttpGet("verify-email")]
    [ProducesResponseType(StatusCodes.Status302Found)]
    public async Task<IActionResult> VerifyEmailGet([FromQuery] string token, CancellationToken cancellationToken)
    {
        try
        {
            await _auth.VerifyEmailAsync(token, cancellationToken);
            return Redirect(AuthFrontendLinks.VerifyEmailResult(_app.FrontendBaseUrl, success: true));
        }
        catch (BusinessException)
        {
            return Redirect(AuthFrontendLinks.VerifyEmailResult(_app.FrontendBaseUrl, success: false));
        }
    }

    /// <summary>Called by the SPA /verify-email page via fetch (Vite XHR proxy is fine).</summary>
    [HttpPost("verify-email")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailRequest request, CancellationToken cancellationToken)
    {
        await _auth.VerifyEmailAsync(request.Token, cancellationToken);
        return NoContent();
    }

    [HttpPost("resend-verification")]
    [EnableRateLimiting("resend")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ResendVerification([FromBody] ResendVerificationRequest request, CancellationToken cancellationToken)
    {
        await _auth.ResendVerificationAsync(request.Email, cancellationToken);
        return NoContent();
    }

    [HttpPost("login")]
    [EnableRateLimiting("login")]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<LoginResponse>> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        await _loginValidator.ValidateAndThrowAsync(request, cancellationToken);
        var result = await _auth.LoginAsync(request, cancellationToken);
        SetRefreshCookie(result.RefreshTokenRaw, result.RefreshExpiresAtUtc);
        return Ok(new LoginResponse(result.AccessToken, result.User));
    }

    [HttpPost("refresh")]
    [ProducesResponseType(typeof(LoginResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResponse>> Refresh(CancellationToken cancellationToken)
    {
        var raw = Request.Cookies[CookieNames.RefreshToken];
        // Missing cookie is the normal anonymous case — return 401 JSON without throwing
        // (avoids VS "user-unhandled" break on BusinessException on every page load).
        if (string.IsNullOrWhiteSpace(raw))
        {
            return StatusCode(StatusCodes.Status401Unauthorized, new
            {
                code = AuthErrorCodes.RefreshTokenInvalid,
                message = "Refresh token is missing.",
                @params = (object?)null
            });
        }

        var result = await _auth.RefreshAsync(raw, cancellationToken);
        SetRefreshCookie(result.RefreshTokenRaw, result.RefreshExpiresAtUtc);
        return Ok(new LoginResponse(result.AccessToken, result.User));
    }

    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken cancellationToken)
    {
        var raw = Request.Cookies[CookieNames.RefreshToken];
        await _auth.LogoutAsync(raw, cancellationToken);
        ClearRefreshCookie();
        return NoContent();
    }

    [HttpPost("forgot-password")]
    [EnableRateLimiting("forgot")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        await _forgotValidator.ValidateAndThrowAsync(request, cancellationToken);
        await _auth.ForgotPasswordAsync(request.Email, cancellationToken);
        return NoContent();
    }

    [HttpPost("reset-password")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        await _resetValidator.ValidateAndThrowAsync(request, cancellationToken);
        await _auth.ResetPasswordAsync(request, cancellationToken);
        ClearRefreshCookie();
        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    [ProducesResponseType(typeof(AuthUserDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AuthUserDto>> Me(CancellationToken cancellationToken)
    {
        var userId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);
        return Ok(await _auth.GetMeAsync(userId, cancellationToken));
    }

    [Authorize]
    [HttpPost("change-password")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        await _changePasswordValidator.ValidateAndThrowAsync(request, cancellationToken);
        var userId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);
        await _auth.ChangePasswordAsync(userId, request, cancellationToken);
        ClearRefreshCookie();
        return NoContent();
    }

    private void SetRefreshCookie(string rawToken, DateTime expiresAtUtc)
    {
        Response.Cookies.Append(
            CookieNames.RefreshToken,
            rawToken,
            new CookieOptions
            {
                HttpOnly = true,
                // Secure when the request is HTTPS (always in production behind TLS).
                Secure = Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Path = "/api/auth",
                Expires = expiresAtUtc
            });
    }

    private void ClearRefreshCookie()
    {
        Response.Cookies.Delete(CookieNames.RefreshToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Path = "/api/auth"
        });
    }
}

public sealed record LoginResponse(string AccessToken, AuthUserDto User);

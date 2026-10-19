using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Cart;
using Mebel.Application.Features.Orders;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/orders")]
public sealed class OrdersController : ControllerBase
{
    private readonly IOrderPlacementService _orders;
    private readonly ICurrentUser _user;

    public OrdersController(IOrderPlacementService orders, ICurrentUser user)
    {
        _orders = orders;
        _user = user;
    }

    [HttpPost]
    [EnableRateLimiting("order")]
    [ProducesResponseType(typeof(PlaceOrderApiResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(PlaceOrderApiResponse), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<PlaceOrderApiResponse>> Place(
        [FromBody] PlaceOrderRequest request,
        CancellationToken cancellationToken)
    {
        // Optional JWT: ensure Bearer principal is applied when present (guests still allowed).
        if (!_user.IsAuthenticated && Request.Headers.ContainsKey("Authorization"))
        {
            var auth = await HttpContext.AuthenticateAsync(JwtBearerDefaults.AuthenticationScheme);
            if (auth.Succeeded && auth.Principal is not null)
            {
                HttpContext.User = auth.Principal;
            }
        }

        Guid? key = null;
        if (Request.Headers.TryGetValue("Idempotency-Key", out var raw)
            && Guid.TryParse(raw.ToString(), out var parsed))
        {
            key = parsed;
        }

        var guestCookie = Request.Cookies[CookieNames.GuestSession];
        var result = await _orders.PlaceAsync(request, key, _user.UserId, guestCookie, cancellationToken);

        if (!string.IsNullOrEmpty(result.GuestSessionRawToken) && result.GuestSessionExpiresAt is DateTime exp)
        {
            Response.Cookies.Append(
                CookieNames.GuestSession,
                result.GuestSessionRawToken,
                new CookieOptions
                {
                    HttpOnly = true,
                    Secure = Request.IsHttps,
                    SameSite = SameSiteMode.Lax,
                    Path = "/",
                    Expires = exp
                });
        }

        var body = new PlaceOrderApiResponse(
            result.Ok,
            result.Order,
            result.PaymentRedirectUrl,
            result.Validation,
            result.ErrorCode);

        if (!result.Ok && result.Validation is { RemovedItems.Count: > 0 })
        {
            return Conflict(body);
        }

        if (!result.Ok)
        {
            return BadRequest(body);
        }

        return Ok(body);
    }
}

public sealed record PlaceOrderApiResponse(
    bool Ok,
    OrderSummaryDto? Order,
    string? PaymentRedirectUrl,
    CartValidateResponse? Validation,
    string? ErrorCode);

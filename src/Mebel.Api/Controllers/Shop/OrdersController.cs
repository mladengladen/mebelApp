using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Cart;
using Mebel.Application.Features.Orders;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/orders")]
public sealed class OrdersController : ControllerBase
{
    private readonly IOrderPlacementService _orders;
    private readonly IOrderQueryService _query;
    private readonly IOrderStatusService _status;
    private readonly ICurrentUser _user;

    public OrdersController(
        IOrderPlacementService orders,
        IOrderQueryService query,
        IOrderStatusService status,
        ICurrentUser user)
    {
        _orders = orders;
        _query = query;
        _status = status;
        _user = user;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<OrderListItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<OrderListItemDto>>> ListMine(CancellationToken cancellationToken)
    {
        await TryApplyBearerAsync();
        var list = await _query.ListMineAsync(_user.UserId, GuestCookie(), cancellationToken);
        return Ok(list);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(OrderDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrderDetailDto>> GetMine(int id, CancellationToken cancellationToken)
    {
        await TryApplyBearerAsync();
        var detail = await _query.GetMineAsync(id, _user.UserId, GuestCookie(), cancellationToken);
        return detail is null ? NotFound() : Ok(detail);
    }

    [HttpPost("{id:int}/cancel")]
    [ProducesResponseType(typeof(OrderDetailDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<OrderDetailDto>> CancelMine(int id, CancellationToken cancellationToken)
    {
        await TryApplyBearerAsync();
        var result = await _status.CancelByCustomerAsync(id, _user.UserId, GuestCookie(), cancellationToken);
        return Ok(result.Order);
    }

    [HttpGet("track/{token:guid}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(OrderDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<OrderDetailDto>> Track(Guid token, CancellationToken cancellationToken)
    {
        var detail = await _query.GetByTrackingTokenAsync(token, cancellationToken);
        return detail is null ? NotFound() : Ok(detail);
    }

    [HttpPost("track/{token:guid}/cancel")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(OrderDetailDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<OrderDetailDto>> CancelByTrack(Guid token, CancellationToken cancellationToken)
    {
        var result = await _status.CancelByTrackingTokenAsync(token, cancellationToken);
        return Ok(result.Order);
    }

    [HttpPost]
    [EnableRateLimiting("order")]
    [ProducesResponseType(typeof(PlaceOrderApiResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(PlaceOrderApiResponse), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<PlaceOrderApiResponse>> Place(
        [FromBody] PlaceOrderRequest request,
        CancellationToken cancellationToken)
    {
        await TryApplyBearerAsync();

        Guid? key = null;
        if (Request.Headers.TryGetValue("Idempotency-Key", out var raw)
            && Guid.TryParse(raw.ToString(), out var parsed))
        {
            key = parsed;
        }

        var result = await _orders.PlaceAsync(request, key, _user.UserId, GuestCookie(), cancellationToken);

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

    private string? GuestCookie() => Request.Cookies[CookieNames.GuestSession];

    private async Task TryApplyBearerAsync()
    {
        if (!_user.IsAuthenticated && Request.Headers.ContainsKey("Authorization"))
        {
            var auth = await HttpContext.AuthenticateAsync(JwtBearerDefaults.AuthenticationScheme);
            if (auth.Succeeded && auth.Principal is not null)
            {
                HttpContext.User = auth.Principal;
            }
        }
    }
}

public sealed record PlaceOrderApiResponse(
    bool Ok,
    OrderSummaryDto? Order,
    string? PaymentRedirectUrl,
    CartValidateResponse? Validation,
    string? ErrorCode);

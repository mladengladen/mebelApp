using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Cart;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/cart")]
public sealed class CartController : ControllerBase
{
    private readonly ICartService _cart;
    private readonly ICurrentUser _user;

    public CartController(ICartService cart, ICurrentUser user)
    {
        _cart = cart;
        _user = user;
    }

    [HttpPost("price")]
    [ProducesResponseType(typeof(CartPriceResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<CartPriceResponse>> Price([FromBody] PriceCartRequest request, CancellationToken cancellationToken)
        => Ok(await _cart.PriceAsync(request.Items, request.DeliveryMethod, request.SettlementId, cancellationToken));

    [HttpPost("validate")]
    [ProducesResponseType(typeof(CartValidateResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<CartValidateResponse>> Validate([FromBody] PriceCartRequest request, CancellationToken cancellationToken)
        => Ok(await _cart.ValidateAsync(request.Items, request.DeliveryMethod, _user.UserId, request.SettlementId, cancellationToken));
}

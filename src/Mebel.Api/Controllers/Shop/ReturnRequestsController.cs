using FluentValidation;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Returns;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Authorize]
[Route("api/return-requests")]
public sealed class ReturnRequestsController : ControllerBase
{
    private readonly IReturnRequestService _returns;
    private readonly ICurrentUser _user;
    private readonly IValidator<CreateReturnRequestBody> _validator;

    public ReturnRequestsController(
        IReturnRequestService returns,
        ICurrentUser user,
        IValidator<CreateReturnRequestBody> validator)
    {
        _returns = returns;
        _user = user;
        _validator = validator;
    }

    [HttpGet("eligible-items")]
    [ProducesResponseType(typeof(IReadOnlyList<EligibleReturnItemDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<EligibleReturnItemDto>>> Eligible(CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        return Ok(await _returns.ListEligibleItemsAsync(userId, cancellationToken));
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CustomerReturnRequestDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<CustomerReturnRequestDto>>> ListMine(CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        return Ok(await _returns.ListMineAsync(userId, cancellationToken));
    }

    [HttpPost]
    [RequestSizeLimit(6_000_000)]
    [ProducesResponseType(typeof(CustomerReturnRequestDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<CustomerReturnRequestDto>> Create(
        [FromForm] int orderItemId,
        [FromForm] int quantity,
        [FromForm] string reason,
        IFormFile? image,
        CancellationToken cancellationToken)
    {
        var userId = RequireUserId();
        var body = new CreateReturnRequestBody
        {
            OrderItemId = orderItemId,
            Quantity = quantity,
            Reason = reason ?? string.Empty,
        };
        await _validator.ValidateAndThrowAsync(body, cancellationToken);

        Stream? stream = null;
        if (image is not null && image.Length > 0)
        {
            stream = image.OpenReadStream();
        }

        await using (stream)
        {
            var created = await _returns.CreateAsync(
                userId,
                body,
                stream,
                image?.FileName,
                cancellationToken);
            return Ok(created);
        }
    }

    private int RequireUserId()
    {
        if (_user.UserId is not int userId)
        {
            throw new BusinessException(ReturnErrorCodes.GuestNotAllowed, "Guests cannot request returns.", 401);
        }

        return userId;
    }
}

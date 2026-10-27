using FluentValidation;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Returns;
using Mebel.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class ReturnRequestsController : AdminApiControllerBase
{
    private readonly IAdminReturnService _returns;
    private readonly ICurrentUser _user;
    private readonly IValidator<AdminUpdateReturnStatusRequest> _validator;

    public ReturnRequestsController(
        IAdminReturnService returns,
        ICurrentUser user,
        IValidator<AdminUpdateReturnStatusRequest> validator)
    {
        _returns = returns;
        _user = user;
        _validator = validator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(AdminReturnListResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminReturnListResponse>> List(
        [FromQuery] ReturnRequestStatus? status,
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] string? customer,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 24,
        CancellationToken cancellationToken = default)
    {
        var result = await _returns.ListAsync(
            new AdminReturnListQuery
            {
                Status = status,
                FromDate = fromDate,
                ToDate = toDate,
                Customer = customer,
                Page = page,
                PageSize = pageSize,
            },
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(AdminReturnDetailDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminReturnDetailDto>> Get(int id, CancellationToken cancellationToken)
        => Ok(await _returns.GetAsync(id, cancellationToken));

    [HttpPost("{id:int}/status")]
    [ProducesResponseType(typeof(AdminReturnDetailDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminReturnDetailDto>> ChangeStatus(
        int id,
        [FromBody] AdminUpdateReturnStatusRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        if (_user.UserId is not int adminId)
        {
            return Unauthorized();
        }

        return Ok(await _returns.UpdateStatusAsync(id, adminId, request, cancellationToken));
    }
}

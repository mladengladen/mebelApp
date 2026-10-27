using FluentValidation;
using Mebel.Application.Features.Settlements;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class SettlementsController : AdminApiControllerBase
{
    private readonly IAdminSettlementService _settlements;
    private readonly IValidator<UpdateAdminSettlementRequest> _validator;

    public SettlementsController(
        IAdminSettlementService settlements,
        IValidator<UpdateAdminSettlementRequest> validator)
    {
        _settlements = settlements;
        _validator = validator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AdminSettlementDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AdminSettlementDto>>> List(CancellationToken cancellationToken)
        => Ok(await _settlements.ListAsync(cancellationToken));

    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(AdminSettlementDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminSettlementDto>> Update(
        int id,
        [FromBody] UpdateAdminSettlementRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _settlements.UpdateAsync(id, request, cancellationToken));
    }
}

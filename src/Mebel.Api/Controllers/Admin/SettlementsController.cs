using FluentValidation;
using Mebel.Application.Features.Settlements;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class SettlementsController : AdminApiControllerBase
{
    private readonly IAdminSettlementService _settlements;
    private readonly IValidator<CreateAdminSettlementRequest> _createValidator;
    private readonly IValidator<UpdateAdminSettlementRequest> _updateValidator;

    public SettlementsController(
        IAdminSettlementService settlements,
        IValidator<CreateAdminSettlementRequest> createValidator,
        IValidator<UpdateAdminSettlementRequest> updateValidator)
    {
        _settlements = settlements;
        _createValidator = createValidator;
        _updateValidator = updateValidator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(AdminSettlementListResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminSettlementListResponse>> List(
        [FromQuery] string? search,
        [FromQuery] bool? isActive,
        CancellationToken cancellationToken)
        => Ok(await _settlements.ListAsync(search, isActive, cancellationToken));

    [HttpPost]
    [ProducesResponseType(typeof(AdminSettlementDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<AdminSettlementDto>> Create(
        [FromBody] CreateAdminSettlementRequest request,
        CancellationToken cancellationToken)
    {
        await _createValidator.ValidateAndThrowAsync(request, cancellationToken);
        var created = await _settlements.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(List), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(AdminSettlementDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminSettlementDto>> Update(
        int id,
        [FromBody] UpdateAdminSettlementRequest request,
        CancellationToken cancellationToken)
    {
        await _updateValidator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _settlements.UpdateAsync(id, request, cancellationToken));
    }
}

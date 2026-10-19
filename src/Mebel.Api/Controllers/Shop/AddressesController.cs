using System.Security.Claims;
using FluentValidation;
using Mebel.Application.Features.Addresses;
using Mebel.Application.Features.Addresses.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Authorize]
[Route("api/addresses")]
public sealed class AddressesController : ControllerBase
{
    private readonly IAddressService _addresses;
    private readonly IValidator<UpsertAddressRequest> _validator;

    public AddressesController(IAddressService addresses, IValidator<UpsertAddressRequest> validator)
    {
        _addresses = addresses;
        _validator = validator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AddressResponse>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AddressResponse>>> List(CancellationToken cancellationToken)
        => Ok(await _addresses.ListAsync(CurrentUserId(), cancellationToken));

    [HttpPost]
    [ProducesResponseType(typeof(AddressResponse), StatusCodes.Status201Created)]
    public async Task<ActionResult<AddressResponse>> Create([FromBody] UpsertAddressRequest request, CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        var created = await _addresses.CreateAsync(CurrentUserId(), request, cancellationToken);
        return Created($"/api/addresses/{created.Id}", created);
    }

    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(AddressResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<AddressResponse>> Update(int id, [FromBody] UpsertAddressRequest request, CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _addresses.UpdateAsync(CurrentUserId(), id, request, cancellationToken));
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await _addresses.DeleteAsync(CurrentUserId(), id, cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:int}/default")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SetDefault(int id, CancellationToken cancellationToken)
    {
        await _addresses.SetDefaultAsync(CurrentUserId(), id, cancellationToken);
        return NoContent();
    }

    private int CurrentUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}

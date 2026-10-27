using FluentValidation;
using Mebel.Application.Features.Catalog.Admin;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class FabricMaterialsController : AdminApiControllerBase
{
    private readonly IAdminFabricMaterialService _service;
    private readonly IValidator<UpsertAdminFabricMaterialRequest> _validator;

    public FabricMaterialsController(
        IAdminFabricMaterialService service,
        IValidator<UpsertAdminFabricMaterialRequest> validator)
    {
        _service = service;
        _validator = validator;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminFabricMaterialDto>>> List(CancellationToken cancellationToken)
        => Ok(await _service.ListAsync(cancellationToken));

    /// <summary>Duplicate-name check used by the admin UI before save.</summary>
    [HttpGet("exists")]
    public async Task<ActionResult<object>> Exists(
        [FromQuery] string field,
        [FromQuery] string value,
        [FromQuery] int? excludeId,
        CancellationToken cancellationToken)
    {
        if (!string.Equals(field, "name", StringComparison.OrdinalIgnoreCase)
            && !string.Equals(field, "nameMk", StringComparison.OrdinalIgnoreCase))
        {
            return Ok(new { exists = false });
        }

        var exists = await _service.NameExistsAsync(value ?? string.Empty, excludeId, cancellationToken);
        return Ok(new { exists });
    }

    [HttpPost]
    public async Task<ActionResult<AdminFabricMaterialDto>> Create(
        [FromBody] UpsertAdminFabricMaterialRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.CreateAsync(request, cancellationToken));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminFabricMaterialDto>> Update(
        int id,
        [FromBody] UpsertAdminFabricMaterialRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.UpdateAsync(id, request, cancellationToken));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await _service.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}

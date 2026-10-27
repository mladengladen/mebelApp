using FluentValidation;
using Mebel.Application.Features.Catalog.Admin;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class MaterialsController : AdminApiControllerBase
{
    private readonly IAdminMaterialService _service;
    private readonly IValidator<UpsertAdminMaterialRequest> _validator;

    public MaterialsController(IAdminMaterialService service, IValidator<UpsertAdminMaterialRequest> validator)
    {
        _service = service;
        _validator = validator;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminMaterialDto>>> List(CancellationToken cancellationToken)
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
    public async Task<ActionResult<AdminMaterialDto>> Create(
        [FromBody] UpsertAdminMaterialRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.CreateAsync(request, cancellationToken));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminMaterialDto>> Update(
        int id,
        [FromBody] UpsertAdminMaterialRequest request,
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

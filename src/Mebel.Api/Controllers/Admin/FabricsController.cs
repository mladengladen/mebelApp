using FluentValidation;
using Mebel.Application.Features.Catalog.Admin;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class FabricsController : AdminApiControllerBase
{
    private readonly IAdminFabricService _service;
    private readonly IValidator<UpsertAdminFabricRequest> _validator;

    public FabricsController(IAdminFabricService service, IValidator<UpsertAdminFabricRequest> validator)
    {
        _service = service;
        _validator = validator;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminFabricDto>>> List(CancellationToken cancellationToken)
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
    public async Task<ActionResult<AdminFabricDto>> Create(
        [FromBody] UpsertAdminFabricRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.CreateAsync(request, cancellationToken));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminFabricDto>> Update(
        int id,
        [FromBody] UpsertAdminFabricRequest request,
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

    /// <summary>Stages a swatch before the fabric exists; pass stagingId as imageStagingId on create/update.</summary>
    [HttpPost("image/stage")]
    [RequestSizeLimit(6_000_000)]
    public async Task<ActionResult<StagedFabricImageDto>> StageImage(IFormFile file, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest();
        }

        await using var stream = file.OpenReadStream();
        return Ok(await _service.StageImageAsync(stream, file.FileName, cancellationToken));
    }

    [HttpPost("{id:int}/image")]
    [RequestSizeLimit(6_000_000)]
    public async Task<ActionResult<AdminFabricDto>> SetImage(int id, IFormFile file, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest();
        }

        await using var stream = file.OpenReadStream();
        return Ok(await _service.SetImageAsync(id, stream, file.FileName, cancellationToken));
    }

    [HttpDelete("{id:int}/image")]
    public async Task<ActionResult<AdminFabricDto>> RemoveImage(int id, CancellationToken cancellationToken)
        => Ok(await _service.RemoveImageAsync(id, cancellationToken));
}

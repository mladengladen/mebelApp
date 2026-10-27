using FluentValidation;
using Mebel.Application.Features.Catalog.Admin;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class PromotionsController : AdminApiControllerBase
{
    private readonly IAdminPromotionService _service;
    private readonly IValidator<UpsertAdminPromotionRequest> _validator;

    public PromotionsController(IAdminPromotionService service, IValidator<UpsertAdminPromotionRequest> validator)
    {
        _service = service;
        _validator = validator;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminPromotionListItemDto>>> List(CancellationToken cancellationToken)
        => Ok(await _service.ListAsync(cancellationToken));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminPromotionDetailDto>> Get(int id, CancellationToken cancellationToken)
        => Ok(await _service.GetAsync(id, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<AdminPromotionDetailDto>> Create(
        [FromBody] UpsertAdminPromotionRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.CreateAsync(request, cancellationToken));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminPromotionDetailDto>> Update(
        int id,
        [FromBody] UpsertAdminPromotionRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.UpdateAsync(id, request, cancellationToken));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await _service.SoftDeleteAsync(id, cancellationToken);
        return NoContent();
    }

    /// <summary>Uploads a 3:1 banner before the promotion exists; pass the returned stagingId as bannerStagingId.</summary>
    [HttpPost("banner/stage")]
    [RequestSizeLimit(6_000_000)]
    public async Task<ActionResult<StagedBannerDto>> StageBanner(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new { code = "InvalidImage", message = "Image file is required." });
        }

        await using var stream = file.OpenReadStream();
        return Ok(await _service.StageBannerImageAsync(stream, file.FileName, cancellationToken));
    }

    [HttpPost("{id:int}/banner")]
    [RequestSizeLimit(6_000_000)]
    public async Task<ActionResult<AdminPromotionDetailDto>> UploadBanner(
        int id,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new { code = "InvalidImage", message = "Image file is required." });
        }

        await using var stream = file.OpenReadStream();
        return Ok(await _service.SetBannerImageAsync(id, stream, file.FileName, cancellationToken));
    }
}

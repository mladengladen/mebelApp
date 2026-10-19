using FluentValidation;
using Mebel.Application.Features.Catalog.Admin;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class ArticlesController : AdminApiControllerBase
{
    private readonly IAdminArticleService _service;
    private readonly IValidator<UpsertAdminArticleRequest> _validator;

    public ArticlesController(IAdminArticleService service, IValidator<UpsertAdminArticleRequest> validator)
    {
        _service = service;
        _validator = validator;
    }

    [HttpGet]
    public async Task<ActionResult<AdminArticleListResponse>> List(
        [FromQuery] string? search,
        [FromQuery] int? categoryId,
        [FromQuery] bool? isActive,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 24,
        CancellationToken cancellationToken = default)
    {
        var result = await _service.ListAsync(
            new AdminArticleListQuery
            {
                Search = search,
                CategoryId = categoryId,
                IsActive = isActive,
                Page = page,
                PageSize = pageSize,
            },
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminArticleDetailDto>> Get(int id, CancellationToken cancellationToken)
        => Ok(await _service.GetAsync(id, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<AdminArticleDetailDto>> Create(
        [FromBody] UpsertAdminArticleRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.CreateAsync(request, cancellationToken));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminArticleDetailDto>> Update(
        int id,
        [FromBody] UpsertAdminArticleRequest request,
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

    [HttpPost("{id:int}/image")]
    [RequestSizeLimit(6_000_000)]
    public async Task<ActionResult<AdminArticleDetailDto>> UploadImage(
        int id,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new { code = "InvalidImage", message = "Image file is required." });
        }

        await using var stream = file.OpenReadStream();
        return Ok(await _service.SetImageAsync(id, stream, file.FileName, cancellationToken));
    }
}

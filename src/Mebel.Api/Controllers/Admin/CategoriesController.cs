using FluentValidation;
using Mebel.Application.Features.Catalog.Admin;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class CategoriesController : AdminApiControllerBase
{
    private readonly IAdminCategoryService _service;
    private readonly IValidator<UpsertAdminCategoryRequest> _validator;

    public CategoriesController(IAdminCategoryService service, IValidator<UpsertAdminCategoryRequest> validator)
    {
        _service = service;
        _validator = validator;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AdminCategoryDto>>> List(CancellationToken cancellationToken)
        => Ok(await _service.ListAsync(cancellationToken));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminCategoryDto>> Get(int id, CancellationToken cancellationToken)
        => Ok(await _service.GetAsync(id, cancellationToken));

    [HttpPost]
    public async Task<ActionResult<AdminCategoryDto>> Create(
        [FromBody] UpsertAdminCategoryRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.CreateAsync(request, cancellationToken));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AdminCategoryDto>> Update(
        int id,
        [FromBody] UpsertAdminCategoryRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        return Ok(await _service.UpdateAsync(id, request, cancellationToken));
    }

    /// <summary>Reorders sibling categories (drag and drop). Returns the full category list.</summary>
    [HttpPut("reorder")]
    public async Task<ActionResult<IReadOnlyList<AdminCategoryDto>>> Reorder(
        [FromBody] ReorderCategoriesRequest request,
        CancellationToken cancellationToken)
        => Ok(await _service.ReorderAsync(request, cancellationToken));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        await _service.DeleteAsync(id, cancellationToken);
        return NoContent();
    }
}

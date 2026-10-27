namespace Mebel.Application.Features.Catalog.Admin;

public interface IAdminCategoryService
{
    Task<IReadOnlyList<AdminCategoryDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminCategoryDto> GetAsync(int id, CancellationToken cancellationToken = default);
    Task<AdminCategoryDto> CreateAsync(UpsertAdminCategoryRequest request, CancellationToken cancellationToken = default);
    Task<AdminCategoryDto> UpdateAsync(int id, UpsertAdminCategoryRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);

    /// <summary>Applies a new order to sibling categories; returns the full category list.</summary>
    Task<IReadOnlyList<AdminCategoryDto>> ReorderAsync(ReorderCategoriesRequest request, CancellationToken cancellationToken = default);
}

namespace Mebel.Application.Features.Catalog.Admin;

public interface IAdminArticleService
{
    Task<AdminArticleListResponse> ListAsync(AdminArticleListQuery query, CancellationToken cancellationToken = default);
    Task<AdminArticleDetailDto> GetAsync(int id, CancellationToken cancellationToken = default);
    Task<AdminArticleDetailDto> CreateAsync(UpsertAdminArticleRequest request, CancellationToken cancellationToken = default);
    Task<AdminArticleDetailDto> UpdateAsync(int id, UpsertAdminArticleRequest request, CancellationToken cancellationToken = default);
    Task SoftDeleteAsync(int id, CancellationToken cancellationToken = default);
    Task<AdminArticleDetailDto> SetImageAsync(int id, Stream image, string fileName, CancellationToken cancellationToken = default);
}

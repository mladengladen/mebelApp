namespace Mebel.Application.Features.Catalog.Admin;

public interface IAdminArticleService
{
    Task<AdminArticleListResponse> ListAsync(AdminArticleListQuery query, CancellationToken cancellationToken = default);
    Task<AdminArticleDetailDto> GetAsync(int id, CancellationToken cancellationToken = default);
    Task<AdminArticleDetailDto> CreateAsync(UpsertAdminArticleRequest request, CancellationToken cancellationToken = default);
    Task<AdminArticleDetailDto> UpdateAsync(int id, UpsertAdminArticleRequest request, CancellationToken cancellationToken = default);
    Task SoftDeleteAsync(int id, CancellationToken cancellationToken = default);

    Task<AdminArticleActiveDto> SetActiveAsync(int id, bool isActive, CancellationToken cancellationToken = default);

    /// <summary>Validates (3:2) and processes an image without attaching it to an article yet.</summary>
    Task<StagedImageDto> StageImageAsync(Stream image, string fileName, CancellationToken cancellationToken = default);

    /// <summary>Appends an image to an existing article's gallery.</summary>
    Task<AdminArticleDetailDto> AddImageAsync(int id, Stream image, string fileName, string? fillColor, CancellationToken cancellationToken = default);

    Task<AdminArticleDetailDto> DeleteImageAsync(int id, int imageId, CancellationToken cancellationToken = default);
}

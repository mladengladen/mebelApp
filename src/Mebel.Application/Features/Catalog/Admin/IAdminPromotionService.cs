namespace Mebel.Application.Features.Catalog.Admin;

public interface IAdminPromotionService
{
    Task<IReadOnlyList<AdminPromotionListItemDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminPromotionDetailDto> GetAsync(int id, CancellationToken cancellationToken = default);
    Task<AdminPromotionDetailDto> CreateAsync(UpsertAdminPromotionRequest request, CancellationToken cancellationToken = default);
    Task<AdminPromotionDetailDto> UpdateAsync(int id, UpsertAdminPromotionRequest request, CancellationToken cancellationToken = default);
    Task SoftDeleteAsync(int id, CancellationToken cancellationToken = default);
    Task<AdminPromotionDetailDto> SetBannerImageAsync(int id, Stream image, string fileName, CancellationToken cancellationToken = default);

    /// <summary>Validates (3:1) and processes a banner without attaching it to a promotion yet.</summary>
    Task<StagedBannerDto> StageBannerImageAsync(Stream image, string fileName, CancellationToken cancellationToken = default);
}

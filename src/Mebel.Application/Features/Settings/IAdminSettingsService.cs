namespace Mebel.Application.Features.Settings;

public interface IAdminSettingsService
{
    Task<AdminSettingsResponse> GetAsync(CancellationToken cancellationToken = default);

    Task<AdminSettingsResponse> UpdateAsync(
        UpdateAdminSettingsRequest request,
        CancellationToken cancellationToken = default);
}

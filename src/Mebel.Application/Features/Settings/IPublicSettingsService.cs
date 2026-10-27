namespace Mebel.Application.Features.Settings;

public interface IPublicSettingsService
{
    Task<PublicSettingsResponse> GetAsync(CancellationToken cancellationToken = default);
}

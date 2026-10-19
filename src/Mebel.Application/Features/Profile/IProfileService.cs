using Mebel.Application.Features.Profile.Dtos;

namespace Mebel.Application.Features.Profile;

public interface IProfileService
{
    Task<ProfileResponse> GetAsync(int userId, CancellationToken cancellationToken = default);
    Task<ProfileResponse> UpdateAsync(int userId, UpdateProfileRequest request, CancellationToken cancellationToken = default);
}

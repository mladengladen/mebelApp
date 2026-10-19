using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Profile.Dtos;
using Mebel.Domain.Enums;
using Microsoft.Extensions.Options;

namespace Mebel.Application.Features.Profile;

public sealed class ProfileService : IProfileService
{
    private readonly IUserRepository _users;
    private readonly IUnitOfWork _uow;
    private readonly LocalizationOptions _localization;

    public ProfileService(IUserRepository users, IUnitOfWork uow, IOptions<LocalizationOptions> localization)
    {
        _users = users;
        _uow = uow;
        _localization = localization.Value;
    }

    public async Task<ProfileResponse> GetAsync(int userId, CancellationToken cancellationToken = default)
    {
        var user = await _users.GetByIdAsync(userId, cancellationToken) ?? throw new NotFoundException();
        return Map(user);
    }

    public async Task<ProfileResponse> UpdateAsync(int userId, UpdateProfileRequest request, CancellationToken cancellationToken = default)
    {
        var user = await _users.GetByIdForUpdateAsync(userId, cancellationToken) ?? throw new NotFoundException();
        user.FirstName = request.FirstName.Trim();
        user.LastName = request.LastName.Trim();
        user.Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim();
        var lang = request.PreferredLanguage.Trim().ToLowerInvariant();
        user.PreferredLanguage = _localization.SupportedCultures.Contains(lang, StringComparer.OrdinalIgnoreCase)
            ? lang
            : _localization.DefaultCulture;
        await _uow.SaveChangesAsync(cancellationToken);
        return Map(user);
    }

    private static ProfileResponse Map(Domain.Entities.User user) => new(
        user.Id,
        user.Email,
        user.FirstName,
        user.LastName,
        user.Phone,
        user.PreferredLanguage,
        user.Role == UserRole.Admin ? Roles.Admin : Roles.Customer);
}

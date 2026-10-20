namespace Mebel.Application.Features.Users;

public interface IAdminUserService
{
    Task<AdminUserListResponse> ListAsync(
        AdminUserListQuery query,
        CancellationToken cancellationToken = default);

    Task<AdminUserListItemDto> SetActiveAsync(
        int userId,
        int actingAdminUserId,
        bool isActive,
        CancellationToken cancellationToken = default);

    Task<AdminUserListItemDto> SetOrderingBlockedAsync(
        int userId,
        int actingAdminUserId,
        bool isOrderingBlocked,
        CancellationToken cancellationToken = default);

    Task SoftDeleteAsync(
        int userId,
        int actingAdminUserId,
        CancellationToken cancellationToken = default);
}

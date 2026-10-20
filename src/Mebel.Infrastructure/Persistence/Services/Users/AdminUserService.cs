using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Users;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Users;

public sealed class AdminUserService : IAdminUserService
{
    private readonly AppDbContext _db;
    private readonly PagingOptions _paging;

    public AdminUserService(AppDbContext db, IOptions<PagingOptions> paging)
    {
        _db = db;
        _paging = paging.Value;
    }

    public async Task<AdminUserListResponse> ListAsync(
        AdminUserListQuery query,
        CancellationToken cancellationToken = default)
    {
        var page = query.Page < 1 ? 1 : query.Page;
        var pageSize = query.PageSize < 1
            ? _paging.DefaultPageSize
            : Math.Min(query.PageSize, _paging.MaxPageSize);

        var q = _db.Users.AsNoTracking().Where(u => !u.IsDeleted);

        if (query.Role is UserRole role)
        {
            q = q.Where(u => u.Role == role);
        }

        if (query.IsActive is bool active)
        {
            q = q.Where(u => u.IsActive == active);
        }

        if (query.IsOrderingBlocked is bool blocked)
        {
            q = q.Where(u => u.IsOrderingBlocked == blocked);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            q = q.Where(u =>
                u.Email.Contains(term)
                || u.FirstName.Contains(term)
                || u.LastName.Contains(term)
                || (u.Phone != null && u.Phone.Contains(term)));
        }

        var total = await q.CountAsync(cancellationToken);
        var items = await q
            .OrderByDescending(u => u.CreatedAt)
            .ThenBy(u => u.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new AdminUserListItemDto(
                u.Id,
                u.Email,
                u.FirstName,
                u.LastName,
                u.Phone,
                u.Role,
                u.EmailVerified,
                u.IsActive,
                u.IsOrderingBlocked,
                u.CreatedAt))
            .ToListAsync(cancellationToken);

        return new AdminUserListResponse(items, total, page, pageSize);
    }

    public async Task<AdminUserListItemDto> SetActiveAsync(
        int userId,
        int actingAdminUserId,
        bool isActive,
        CancellationToken cancellationToken = default)
    {
        EnsureNotSelf(userId, actingAdminUserId);
        var user = await LoadForUpdateAsync(userId, cancellationToken);
        user.IsActive = isActive;
        await _db.SaveChangesAsync(cancellationToken);
        return ToDto(user);
    }

    public async Task<AdminUserListItemDto> SetOrderingBlockedAsync(
        int userId,
        int actingAdminUserId,
        bool isOrderingBlocked,
        CancellationToken cancellationToken = default)
    {
        EnsureNotSelf(userId, actingAdminUserId);
        var user = await LoadForUpdateAsync(userId, cancellationToken);
        user.IsOrderingBlocked = isOrderingBlocked;
        await _db.SaveChangesAsync(cancellationToken);
        return ToDto(user);
    }

    public async Task SoftDeleteAsync(
        int userId,
        int actingAdminUserId,
        CancellationToken cancellationToken = default)
    {
        EnsureNotSelf(userId, actingAdminUserId);
        var user = await LoadForUpdateAsync(userId, cancellationToken);

        var addresses = await _db.Addresses.AsTracking()
            .Where(a => a.UserId == userId)
            .ToListAsync(cancellationToken);
        _db.Addresses.RemoveRange(addresses);

        var tokens = await _db.UserTokens.AsTracking()
            .Where(t => t.UserId == userId)
            .ToListAsync(cancellationToken);
        _db.UserTokens.RemoveRange(tokens);

        UserAnonymizer.Apply(user);
        await _db.SaveChangesAsync(cancellationToken);
    }

    private async Task<Domain.Entities.User> LoadForUpdateAsync(int userId, CancellationToken cancellationToken)
    {
        return await _db.Users.AsTracking()
            .FirstOrDefaultAsync(u => u.Id == userId && !u.IsDeleted, cancellationToken)
            ?? throw new BusinessException(UserErrorCodes.NotFound, "User was not found.", 404);
    }

    private static void EnsureNotSelf(int userId, int actingAdminUserId)
    {
        if (userId == actingAdminUserId)
        {
            throw new BusinessException(
                UserErrorCodes.CannotModifySelf,
                "You cannot change or delete your own account from this screen.",
                400);
        }
    }

    private static AdminUserListItemDto ToDto(Domain.Entities.User u) => new(
        u.Id,
        u.Email,
        u.FirstName,
        u.LastName,
        u.Phone,
        u.Role,
        u.EmailVerified,
        u.IsActive,
        u.IsOrderingBlocked,
        u.CreatedAt);
}

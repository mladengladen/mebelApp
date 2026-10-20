using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Users;

public sealed class AdminUserListQuery
{
    public string? Search { get; set; }
    public UserRole? Role { get; set; }
    public bool? IsActive { get; set; }
    public bool? IsOrderingBlocked { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 24;
}

public sealed record AdminUserListItemDto(
    int Id,
    string Email,
    string FirstName,
    string LastName,
    string? Phone,
    UserRole Role,
    bool EmailVerified,
    bool IsActive,
    bool IsOrderingBlocked,
    DateTime CreatedAt);

public sealed record AdminUserListResponse(
    IReadOnlyList<AdminUserListItemDto> Items,
    int TotalCount,
    int Page,
    int PageSize);

public sealed class AdminSetUserActiveRequest
{
    public bool IsActive { get; set; }
}

public sealed class AdminSetOrderingBlockedRequest
{
    public bool IsOrderingBlocked { get; set; }
}

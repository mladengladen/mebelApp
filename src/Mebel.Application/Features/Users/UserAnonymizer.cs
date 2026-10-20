using Mebel.Domain.Entities;

namespace Mebel.Application.Features.Users;

/// <summary>Applies soft-delete anonymization so the original email can re-register.</summary>
public static class UserAnonymizer
{
    public static string DeletedEmail(int userId) => $"deleted-{userId}@deleted.invalid";

    public static void Apply(User user)
    {
        ArgumentNullException.ThrowIfNull(user);
        user.Email = DeletedEmail(user.Id);
        user.FirstName = "Deleted";
        user.LastName = "User";
        user.Phone = null;
        user.PasswordHash = string.Empty;
        user.EmailVerified = false;
        user.EmailVerifiedAt = null;
        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        user.IsActive = false;
        user.IsDeleted = true;
        user.IsOrderingBlocked = false;
    }
}

using Mebel.Application.Features.Users;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Xunit;

namespace Mebel.Application.Tests.Users;

public sealed class UserAnonymizerTests
{
    [Fact]
    public void DeletedEmail_UsesStablePlaceholder()
    {
        Assert.Equal("deleted-42@deleted.invalid", UserAnonymizer.DeletedEmail(42));
    }

    [Fact]
    public void Apply_ClearsPersonalDataAndMarksDeleted()
    {
        var user = new User
        {
            Id = 7,
            Email = "Buyer@Example.com",
            FirstName = "Ana",
            LastName = "Petrovska",
            Phone = "+38970111222",
            PasswordHash = "hash",
            EmailVerified = true,
            EmailVerifiedAt = DateTime.UtcNow,
            FailedLoginCount = 3,
            LockoutEnd = DateTime.UtcNow.AddMinutes(10),
            IsActive = true,
            IsDeleted = false,
            IsOrderingBlocked = true,
            Role = UserRole.Customer,
        };

        UserAnonymizer.Apply(user);

        Assert.Equal("deleted-7@deleted.invalid", user.Email);
        Assert.Equal("Deleted", user.FirstName);
        Assert.Equal("User", user.LastName);
        Assert.Null(user.Phone);
        Assert.Equal(string.Empty, user.PasswordHash);
        Assert.False(user.EmailVerified);
        Assert.Null(user.EmailVerifiedAt);
        Assert.Equal(0, user.FailedLoginCount);
        Assert.Null(user.LockoutEnd);
        Assert.False(user.IsActive);
        Assert.True(user.IsDeleted);
        Assert.False(user.IsOrderingBlocked);
    }
}

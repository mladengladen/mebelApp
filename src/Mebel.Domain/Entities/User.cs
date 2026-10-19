using Mebel.Domain.Enums;

namespace Mebel.Domain.Entities;

public class User
{
    public int Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public UserRole Role { get; set; } = UserRole.Customer;
    public string PreferredLanguage { get; set; } = "en";
    public bool EmailVerified { get; set; }
    public DateTime? EmailVerifiedAt { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsDeleted { get; set; }
    public int FailedLoginCount { get; set; }
    public DateTime? LockoutEnd { get; set; }
    public bool IsOrderingBlocked { get; set; }
    public DateTime CreatedAt { get; set; }

    public ICollection<UserToken> Tokens { get; set; } = new List<UserToken>();
    public ICollection<Address> Addresses { get; set; } = new List<Address>();
}

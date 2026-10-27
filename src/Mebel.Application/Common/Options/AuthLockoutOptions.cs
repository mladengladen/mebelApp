namespace Mebel.Application.Common.Options;

public sealed class AuthLockoutOptions
{
    public const string SectionName = "AuthLockout";

    public int MaxFailedAttempts { get; set; } = 5;
    public int LockoutMinutes { get; set; } = 15;
}

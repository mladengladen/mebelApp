namespace Mebel.Application.Common.Options;

public sealed class TokenLifetimeOptions
{
    public const string SectionName = "TokenLifetime";

    public int EmailVerificationHours { get; set; } = 24;
    public int PasswordResetHours { get; set; } = 2;
}

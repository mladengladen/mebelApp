namespace Mebel.Domain.Enums;

public enum UserTokenType : byte
{
    EmailVerify = 1,
    PasswordReset = 2,
    RefreshToken = 3
}

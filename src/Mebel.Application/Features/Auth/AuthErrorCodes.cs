namespace Mebel.Application.Features.Auth;

public static class AuthErrorCodes
{
    public const string EmailAlreadyRegistered = "EmailAlreadyRegistered";
    public const string InvalidCredentials = "InvalidCredentials";
    public const string EmailNotVerified = "EmailNotVerified";
    public const string AccountLocked = "AccountLocked";
    public const string AccountDisabled = "AccountDisabled";
    public const string InvalidOrExpiredToken = "InvalidOrExpiredToken";
    public const string RefreshTokenInvalid = "RefreshTokenInvalid";
    public const string RefreshTokenReused = "RefreshTokenReused";
    public const string CsrfHeaderMissing = "CsrfHeaderMissing";
    public const string ValidationFailed = "ValidationFailed";
    public const string Unauthorized = "Unauthorized";
    public const string RateLimited = "RateLimited";
}

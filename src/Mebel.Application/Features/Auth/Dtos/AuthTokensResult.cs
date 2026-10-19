namespace Mebel.Application.Features.Auth.Dtos;

public sealed record AuthTokensResult(
    string AccessToken,
    string RefreshTokenRaw,
    DateTime RefreshExpiresAtUtc,
    AuthUserDto User);

public sealed record AuthUserDto(
    int Id,
    string Email,
    string FirstName,
    string LastName,
    string Role,
    string PreferredLanguage,
    bool EmailVerified);

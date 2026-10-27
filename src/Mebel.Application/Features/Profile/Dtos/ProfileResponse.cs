namespace Mebel.Application.Features.Profile.Dtos;

public sealed record ProfileResponse(
    int Id,
    string Email,
    string FirstName,
    string LastName,
    string? Phone,
    string PreferredLanguage,
    string Role);

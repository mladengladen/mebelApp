namespace Mebel.Application.Features.Profile.Dtos;

public sealed class UpdateProfileRequest
{
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    /// <summary>Dial code used when Phone is national digits (e.g. +389). Defaults to +389.</summary>
    public string? PhoneCountryPrefix { get; set; } = "+389";
    public string PreferredLanguage { get; set; } = "en";
}

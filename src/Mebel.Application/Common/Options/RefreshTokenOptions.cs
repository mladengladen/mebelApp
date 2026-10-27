namespace Mebel.Application.Common.Options;

public sealed class RefreshTokenOptions
{
    public const string SectionName = "RefreshToken";

    public int ReuseGraceSeconds { get; set; } = 30;
}

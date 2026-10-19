namespace Mebel.Application.Common.Options;

public sealed class RateLimitOptions
{
    public const string SectionName = "RateLimit";

    public int LoginPerMinute { get; set; } = 10;
    public int ForgotPasswordPerMinute { get; set; } = 5;
    public int ResendVerificationPerMinute { get; set; } = 5;
    public int OrderPerMinute { get; set; } = 10;
    public int TranslatePerMinute { get; set; } = 30;
}

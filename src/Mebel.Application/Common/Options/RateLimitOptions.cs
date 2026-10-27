namespace Mebel.Application.Common.Options;

public sealed class RateLimitOptions
{
    public const string SectionName = "RateLimit";

    /// <summary>Per-IP limit for login.</summary>
    public int LoginPerMinute { get; set; } = 10;

    /// <summary>Per-IP limit for forgot-password.</summary>
    public int ForgotPasswordPerMinute { get; set; } = 5;

    /// <summary>Per-IP limit for resend-verification.</summary>
    public int ResendVerificationPerMinute { get; set; } = 3;

    /// <summary>Per-email limit for resend-verification (checked before Hangfire enqueue).</summary>
    public int ResendVerificationPerEmailPerMinute { get; set; } = 1;

    /// <summary>Per-email limit for forgot-password (checked before Hangfire enqueue).</summary>
    public int ForgotPasswordPerEmailPerMinute { get; set; } = 1;

    public int OrderPerMinute { get; set; } = 10;
    public int TranslatePerMinute { get; set; } = 30;
}

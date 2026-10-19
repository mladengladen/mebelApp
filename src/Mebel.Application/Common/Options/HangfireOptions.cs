namespace Mebel.Application.Common.Options;

public sealed class HangfireOptions
{
    public const string SectionName = "Hangfire";

    public bool DashboardEnabled { get; set; } = true;
    public int DashboardCookieMinutes { get; set; } = 30;
}

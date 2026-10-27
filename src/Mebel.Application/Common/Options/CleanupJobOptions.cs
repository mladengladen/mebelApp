namespace Mebel.Application.Common.Options;

public sealed class CleanupJobOptions
{
    public const string SectionName = "CleanupJob";

    public string Cron { get; set; } = "0 3 * * *";
}

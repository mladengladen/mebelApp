namespace Mebel.Application.Common.Options;

public sealed class BotCheckOptions
{
    public const string SectionName = "BotCheck";

    public bool Enabled { get; set; }
    public string SiteKey { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
}

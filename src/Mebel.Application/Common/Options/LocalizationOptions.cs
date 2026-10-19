namespace Mebel.Application.Common.Options;

public sealed class LocalizationOptions
{
    public const string SectionName = "Localization";

    public string[] SupportedCultures { get; set; } = ["en", "mk"];
    public string DefaultCulture { get; set; } = "en";
}

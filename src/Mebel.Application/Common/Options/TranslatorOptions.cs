namespace Mebel.Application.Common.Options;

public sealed class TranslatorOptions
{
    public const string SectionName = "Translator";

    public bool Enabled { get; set; }
    public string Endpoint { get; set; } = string.Empty;
    public string Region { get; set; } = string.Empty;
    public string Key { get; set; } = string.Empty;
}

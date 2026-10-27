namespace Mebel.Application.Common.Localization;

public static class LocalizedName
{
    /// <summary>Prefer English when requested and present; otherwise Macedonian.</summary>
    public static string Resolve(string language, string nameMk, string? nameEn)
    {
        if (language.StartsWith("en", StringComparison.OrdinalIgnoreCase)
            && !string.IsNullOrWhiteSpace(nameEn))
        {
            return nameEn;
        }

        return nameMk;
    }

    public static string ResolveArticle(string language, string nameMk, string? nameEn)
        => Resolve(language, nameMk, nameEn);

    public static string? ResolveOptional(string language, string? nameMk, string? nameEn)
    {
        if (language.StartsWith("en", StringComparison.OrdinalIgnoreCase)
            && !string.IsNullOrWhiteSpace(nameEn))
        {
            return nameEn;
        }

        return string.IsNullOrWhiteSpace(nameMk) ? nameEn : nameMk;
    }
}

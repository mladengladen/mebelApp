using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Mebel.Application.Common.Helpers;

public static partial class SlugHelper
{
    public static string FromName(string name)
    {
        var trimmed = name.Trim().ToLowerInvariant();
        var normalized = trimmed.Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(normalized.Length);
        foreach (var c in normalized)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(c);
            if (category == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            if (char.IsLetterOrDigit(c))
            {
                sb.Append(c);
            }
            else if (char.IsWhiteSpace(c) || c is '-' or '_' or '/')
            {
                sb.Append('-');
            }
        }

        var slug = CollapseDashes().Replace(sb.ToString(), "-").Trim('-');
        return string.IsNullOrEmpty(slug) ? "item" : slug;
    }

    [GeneratedRegex("-{2,}")]
    private static partial Regex CollapseDashes();
}

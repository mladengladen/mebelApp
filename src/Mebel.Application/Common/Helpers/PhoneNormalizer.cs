using System.Text.RegularExpressions;

namespace Mebel.Application.Common.Helpers;

public static partial class PhoneNormalizer
{
    /// <summary>Normalizes to E.164-ish +digits (default MK +389 when national digits given).</summary>
    public static string Normalize(string? raw, string defaultCountryPrefix = "+389")
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return string.Empty;
        }

        var trimmed = raw.Trim();
        var digits = DigitsOnly().Replace(trimmed, string.Empty);
        if (trimmed.StartsWith('+'))
        {
            return "+" + digits;
        }

        var prefixDigits = DigitsOnly().Replace(defaultCountryPrefix, string.Empty);
        if (digits.StartsWith(prefixDigits, StringComparison.Ordinal))
        {
            return "+" + digits;
        }

        // Drop leading 0 for national format (e.g. 070… → +38970…)
        if (digits.StartsWith('0'))
        {
            digits = digits[1..];
        }

        return "+" + prefixDigits + digits;
    }

    public static bool IsValidInternational(string? normalized)
        => !string.IsNullOrEmpty(normalized)
           && normalized.StartsWith('+')
           && normalized.Length is >= 8 and <= 16
           && normalized[1..].All(char.IsDigit);

    [GeneratedRegex(@"\D")]
    private static partial Regex DigitsOnly();
}

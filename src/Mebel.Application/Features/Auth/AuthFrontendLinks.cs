namespace Mebel.Application.Features.Auth;

/// <summary>
/// Builds frontend URLs for auth emails.
/// Verification emails must open the SPA route (not /api/… on the Vite origin) —
/// full-page navigation through Vite's /api proxy often never reaches Kestrel (ERR_EMPTY_RESPONSE).
/// The SPA then verifies via XHR POST /api/auth/verify-email (proxy works for fetch).
/// </summary>
public static class AuthFrontendLinks
{
    /// <summary>Email click target: SPA page that POSTs the token to the API via fetch.</summary>
    public static string VerifyEmail(string frontendBaseUrl, string rawToken)
        => $"{TrimBase(frontendBaseUrl)}/verify-email?token={Uri.EscapeDataString(rawToken)}";

    /// <summary>Optional result URL after an API-host GET verify redirect.</summary>
    public static string VerifyEmailResult(string frontendBaseUrl, bool success)
        => $"{TrimBase(frontendBaseUrl)}/verify-email?status={(success ? "ok" : "error")}";

    public static string ResetPassword(string frontendBaseUrl, string rawToken)
        => $"{TrimBase(frontendBaseUrl)}/reset-password?token={Uri.EscapeDataString(rawToken)}";

    private static string TrimBase(string frontendBaseUrl) => frontendBaseUrl.TrimEnd('/');
}

namespace Mebel.Application.Features.Auth;

/// <summary>Builds same-origin frontend URLs for auth emails (Vite proxies /api → API).</summary>
public static class AuthFrontendLinks
{
    /// <summary>
    /// Email click target: GET /api/auth/verify-email?token=… (proxied), then API redirects to the result page.
    /// </summary>
    public static string VerifyEmail(string frontendBaseUrl, string rawToken)
        => $"{TrimBase(frontendBaseUrl)}/api/auth/verify-email?token={Uri.EscapeDataString(rawToken)}";

    public static string VerifyEmailResult(string frontendBaseUrl, bool success)
        => $"{TrimBase(frontendBaseUrl)}/verify-email?status={(success ? "ok" : "error")}";

    public static string ResetPassword(string frontendBaseUrl, string rawToken)
        => $"{TrimBase(frontendBaseUrl)}/reset-password?token={Uri.EscapeDataString(rawToken)}";

    private static string TrimBase(string frontendBaseUrl) => frontendBaseUrl.TrimEnd('/');
}

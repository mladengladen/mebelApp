namespace Mebel.Application.Common.Options;

public sealed class AppOptions
{
    public const string SectionName = "App";

    /// <summary>
    /// Public SPA origin used in emails (e.g. http://localhost:5173).
    /// Verification emails link to {FrontendBaseUrl}/verify-email?token=… (SPA),
    /// not to /api/… on that host — Vite full-page /api proxy can return ERR_EMPTY_RESPONSE.
    /// </summary>
    public string FrontendBaseUrl { get; set; } = "http://localhost:5173";
    public string[] CorsOrigins { get; set; } = ["http://localhost:5173"];
    public string StoreTimeZone { get; set; } = "Europe/Skopje";
    public string[] TrustedProxies { get; set; } = [];
}

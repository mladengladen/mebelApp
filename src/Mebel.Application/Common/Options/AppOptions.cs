namespace Mebel.Application.Common.Options;

public sealed class AppOptions
{
    public const string SectionName = "App";

    public string FrontendBaseUrl { get; set; } = "http://localhost:5173";
    public string[] CorsOrigins { get; set; } = ["http://localhost:5173"];
    public string StoreTimeZone { get; set; } = "Europe/Skopje";
    public string[] TrustedProxies { get; set; } = [];
}

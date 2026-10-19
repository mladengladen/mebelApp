namespace Mebel.Application.Common.Options;

public sealed class CsrfOptions
{
    public const string SectionName = "Csrf";

    public string HeaderName { get; set; } = "X-Requested-With";
    public string HeaderValue { get; set; } = "mebel-web";
}

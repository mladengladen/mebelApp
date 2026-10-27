using Mebel.Application.Features.Auth;
using Xunit;

namespace Mebel.Application.Tests.Auth;

public sealed class AuthFrontendLinksTests
{
    [Fact]
    public void VerifyEmail_UsesSpaRoute_NotViteApiProxy_AndUrlEncodesToken()
    {
        // Must NOT be /api/auth/verify-email on the frontend origin (Vite full-page proxy breaks).
        var link = AuthFrontendLinks.VerifyEmail("http://localhost:5173/", "abc+/=xyz");
        Assert.Equal("http://localhost:5173/verify-email?token=abc%2B%2F%3Dxyz", link);
        Assert.DoesNotContain("/api/", link, StringComparison.Ordinal);
    }

    [Fact]
    public void VerifyEmail_UrlSafeToken_PassesThroughUnchanged()
    {
        var token = "Ab0-_XyZ";
        var link = AuthFrontendLinks.VerifyEmail("http://localhost:5173", token);
        Assert.Equal($"http://localhost:5173/verify-email?token={token}", link);
    }

    [Fact]
    public void VerifyEmailResult_OkAndError()
    {
        Assert.Equal(
            "http://localhost:5173/verify-email?status=ok",
            AuthFrontendLinks.VerifyEmailResult("http://localhost:5173/", success: true));
        Assert.Equal(
            "http://localhost:5173/verify-email?status=error",
            AuthFrontendLinks.VerifyEmailResult("http://localhost:5173", success: false));
    }
}

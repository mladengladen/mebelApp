using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Auth;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Email;

public sealed class AuthEmailSender : IAuthEmailSender
{
    private readonly IEmailQueue _queue;
    private readonly AppOptions _app;

    public AuthEmailSender(IEmailQueue queue, IOptions<AppOptions> app)
    {
        _queue = queue;
        _app = app.Value;
    }

    public void SendEmailVerification(string toEmail, string firstName, string rawToken, string language)
    {
        // SPA route only — do not email /api/… on the Vite host (full-page proxy → ERR_EMPTY_RESPONSE).
        var link = AuthFrontendLinks.VerifyEmail(_app.FrontendBaseUrl, rawToken);
        var safeHref = Escape(link);
        var (subject, body) = language.StartsWith("mk", StringComparison.OrdinalIgnoreCase)
            ? ($"Потврдете ја вашата е-пошта", $"<p>Здраво {Escape(firstName)},</p><p>Потврдете ја е-поштата: <a href=\"{safeHref}\">{safeHref}</a></p>")
            : ($"Verify your email", $"<p>Hi {Escape(firstName)},</p><p>Please verify your email: <a href=\"{safeHref}\">{safeHref}</a></p>");
        _queue.Enqueue(toEmail, subject, body);
    }

    public void SendPasswordReset(string toEmail, string firstName, string rawToken, string language)
    {
        var link = AuthFrontendLinks.ResetPassword(_app.FrontendBaseUrl, rawToken);
        var safeHref = Escape(link);
        var (subject, body) = language.StartsWith("mk", StringComparison.OrdinalIgnoreCase)
            ? ($"Ресетирање на лозинка", $"<p>Здраво {Escape(firstName)},</p><p>Ресетирајте ја лозинката: <a href=\"{safeHref}\">{safeHref}</a></p>")
            : ($"Reset your password", $"<p>Hi {Escape(firstName)},</p><p>Reset your password: <a href=\"{safeHref}\">{safeHref}</a></p>");
        _queue.Enqueue(toEmail, subject, body);
    }

    private static string Escape(string value) => System.Net.WebUtility.HtmlEncode(value);
}

using Mebel.Application.Common.Interfaces;

namespace Mebel.Infrastructure.BackgroundJobs;

/// <summary>Thin Hangfire job: sends one email via IEmailService.</summary>
public sealed class SendEmailJob
{
    private readonly IEmailService _email;

    public SendEmailJob(IEmailService email) => _email = email;

    public Task ExecuteAsync(string to, string subject, string htmlBody, CancellationToken cancellationToken)
        => _email.SendAsync(to, subject, htmlBody, cancellationToken);
}

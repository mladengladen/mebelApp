using Hangfire;
using Mebel.Application.Common.Interfaces;
using Mebel.Infrastructure.BackgroundJobs;

namespace Mebel.Infrastructure.Email;

public sealed class HangfireEmailQueue : IEmailQueue
{
    private readonly IBackgroundJobClient _jobs;

    public HangfireEmailQueue(IBackgroundJobClient jobs) => _jobs = jobs;

    public void Enqueue(string to, string subject, string htmlBody)
        => _jobs.Enqueue<SendEmailJob>(j => j.ExecuteAsync(to, subject, htmlBody, CancellationToken.None));
}

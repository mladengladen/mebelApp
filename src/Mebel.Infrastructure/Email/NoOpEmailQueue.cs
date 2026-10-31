using Mebel.Application.Common.Interfaces;

namespace Mebel.Infrastructure.Email;

/// <summary>Used when <c>Persistence:SkipDatabase</c> is true (no Hangfire SQL storage).</summary>
public sealed class NoOpEmailQueue : IEmailQueue
{
    public void Enqueue(string to, string subject, string htmlBody)
    {
    }
}

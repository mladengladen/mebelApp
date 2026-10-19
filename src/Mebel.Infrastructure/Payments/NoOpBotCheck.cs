using Mebel.Application.Common.Interfaces;

namespace Mebel.Infrastructure.Payments;

public sealed class NoOpBotCheck : IBotCheck
{
    public Task<bool> VerifyAsync(string token, CancellationToken cancellationToken = default)
        => Task.FromResult(true);
}

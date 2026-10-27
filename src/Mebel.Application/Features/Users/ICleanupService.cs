namespace Mebel.Application.Features.Users;

public interface ICleanupService
{
    /// <summary>
    /// Purges expired <c>UserTokens</c> and expired <c>GuestSessions</c>
    /// (nulls <c>Orders.GuestSessionId</c> first).
    /// </summary>
    Task CleanupExpiredAsync(CancellationToken cancellationToken = default);
}

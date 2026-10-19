namespace Mebel.Application.Features.GuestSessions;

public interface IGuestSessionService
{
    Task<(int SessionId, string RawToken, DateTime ExpiresAt)> CreateOrExtendAsync(
        string? existingRawToken,
        CancellationToken cancellationToken = default);

    Task<int?> FindValidSessionIdAsync(string? rawToken, CancellationToken cancellationToken = default);
}

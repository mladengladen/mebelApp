using System.Security.Cryptography;
using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.GuestSessions;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Services.GuestSessions;

public sealed class GuestSessionService : IGuestSessionService
{
    private readonly AppDbContext _db;
    private readonly ITokenHasher _hasher;
    private readonly TimeProvider _clock;

    public GuestSessionService(AppDbContext db, ITokenHasher hasher, TimeProvider clock)
    {
        _db = db;
        _hasher = hasher;
        _clock = clock;
    }

    public async Task<(int SessionId, string RawToken, DateTime ExpiresAt)> CreateOrExtendAsync(
        string? existingRawToken,
        CancellationToken cancellationToken = default)
    {
        var days = await GetGuestDaysAsync(cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;
        var expires = now.AddDays(days);

        if (!string.IsNullOrWhiteSpace(existingRawToken))
        {
            var hash = _hasher.Hash(existingRawToken);
            var existing = await _db.GuestSessions
                .FirstOrDefaultAsync(s => s.TokenHash == hash && s.ExpiresAt > now, cancellationToken);
            if (existing is not null)
            {
                existing.ExpiresAt = expires;
                _db.GuestSessions.Update(existing);
                await _db.SaveChangesAsync(cancellationToken);
                return (existing.Id, existingRawToken, expires);
            }
        }

        var raw = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
        var session = new GuestSession
        {
            TokenHash = _hasher.Hash(raw),
            CreatedAt = now,
            ExpiresAt = expires
        };
        _db.GuestSessions.Add(session);
        await _db.SaveChangesAsync(cancellationToken);
        return (session.Id, raw, expires);
    }

    public async Task<int?> FindValidSessionIdAsync(string? rawToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawToken))
        {
            return null;
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        var hash = _hasher.Hash(rawToken);
        return await _db.GuestSessions.AsNoTracking()
            .Where(s => s.TokenHash == hash && s.ExpiresAt > now)
            .Select(s => (int?)s.Id)
            .FirstOrDefaultAsync(cancellationToken);
    }

    private async Task<int> GetGuestDaysAsync(CancellationToken cancellationToken)
    {
        var raw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.GuestSessionDays)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);
        return int.TryParse(raw, out var d) && d > 0 ? d : 7;
    }
}

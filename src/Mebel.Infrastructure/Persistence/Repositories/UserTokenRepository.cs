using Mebel.Application.Common.Interfaces;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Repositories;

public sealed class UserTokenRepository : IUserTokenRepository
{
    private readonly AppDbContext _db;

    public UserTokenRepository(AppDbContext db) => _db = db;

    public Task<UserToken?> FindByHashAsync(string tokenHash, UserTokenType type, CancellationToken cancellationToken = default)
        => _db.UserTokens.AsNoTracking().FirstOrDefaultAsync(t => t.TokenHash == tokenHash && t.Type == type, cancellationToken);

    public Task<UserToken?> FindByHashForUpdateAsync(string tokenHash, UserTokenType type, CancellationToken cancellationToken = default)
        => _db.UserTokens.AsTracking().FirstOrDefaultAsync(t => t.TokenHash == tokenHash && t.Type == type, cancellationToken);

    public void Add(UserToken token) => _db.UserTokens.Add(token);

    public async Task RevokeAllRefreshTokensAsync(int userId, DateTime utcNow, CancellationToken cancellationToken = default)
    {
        var tokens = await _db.UserTokens.AsTracking()
            .Where(t => t.UserId == userId && t.Type == UserTokenType.RefreshToken && t.UsedAt == null)
            .ToListAsync(cancellationToken);
        foreach (var token in tokens)
        {
            token.UsedAt = utcNow;
        }
    }

    public async Task InvalidateUnusedTokensAsync(int userId, UserTokenType type, DateTime utcNow, CancellationToken cancellationToken = default)
    {
        var tokens = await _db.UserTokens.AsTracking()
            .Where(t => t.UserId == userId && t.Type == type && t.UsedAt == null)
            .ToListAsync(cancellationToken);
        foreach (var token in tokens)
        {
            token.UsedAt = utcNow;
        }
    }
}

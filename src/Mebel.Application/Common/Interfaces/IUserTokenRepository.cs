using Mebel.Domain.Entities;
using Mebel.Domain.Enums;

namespace Mebel.Application.Common.Interfaces;

public interface IUserTokenRepository
{
    Task<UserToken?> FindByHashAsync(string tokenHash, UserTokenType type, CancellationToken cancellationToken = default);
    Task<UserToken?> FindByHashForUpdateAsync(string tokenHash, UserTokenType type, CancellationToken cancellationToken = default);
    void Add(UserToken token);
    Task RevokeAllRefreshTokensAsync(int userId, DateTime utcNow, CancellationToken cancellationToken = default);
    Task InvalidateUnusedTokensAsync(int userId, UserTokenType type, DateTime utcNow, CancellationToken cancellationToken = default);
}

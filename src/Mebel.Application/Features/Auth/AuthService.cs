using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Auth.Dtos;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Mebel.Application.Features.Auth;

public sealed class AuthService : IAuthService
{
    private readonly IUserRepository _users;
    private readonly IUserTokenRepository _tokens;
    private readonly IUnitOfWork _uow;
    private readonly IPasswordHasher _passwordHasher;
    private readonly ITokenHasher _tokenHasher;
    private readonly IJwtTokenService _jwt;
    private readonly IAuthEmailSender _emails;
    private readonly IAuthAttemptGate _attemptGate;
    private readonly TimeProvider _clock;
    private readonly JwtOptions _jwtOptions;
    private readonly AuthLockoutOptions _lockout;
    private readonly RefreshTokenOptions _refreshOptions;
    private readonly TokenLifetimeOptions _tokenLifetime;
    private readonly LocalizationOptions _localization;
    private readonly RateLimitOptions _rateLimits;
    private readonly ILogger<AuthService> _logger;

    public AuthService(
        IUserRepository users,
        IUserTokenRepository tokens,
        IUnitOfWork uow,
        IPasswordHasher passwordHasher,
        ITokenHasher tokenHasher,
        IJwtTokenService jwt,
        IAuthEmailSender emails,
        IAuthAttemptGate attemptGate,
        TimeProvider clock,
        IOptions<JwtOptions> jwtOptions,
        IOptions<AuthLockoutOptions> lockout,
        IOptions<RefreshTokenOptions> refreshOptions,
        IOptions<TokenLifetimeOptions> tokenLifetime,
        IOptions<LocalizationOptions> localization,
        IOptions<RateLimitOptions> rateLimits,
        ILogger<AuthService> logger)
    {
        _users = users;
        _tokens = tokens;
        _uow = uow;
        _passwordHasher = passwordHasher;
        _tokenHasher = tokenHasher;
        _jwt = jwt;
        _emails = emails;
        _attemptGate = attemptGate;
        _clock = clock;
        _jwtOptions = jwtOptions.Value;
        _lockout = lockout.Value;
        _refreshOptions = refreshOptions.Value;
        _tokenLifetime = tokenLifetime.Value;
        _localization = localization.Value;
        _rateLimits = rateLimits.Value;
        _logger = logger;
    }

    public async Task RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        var email = EmailNormalizer.Normalize(request.Email);
        if (await _users.EmailExistsAsync(email, cancellationToken))
        {
            throw new BusinessException(AuthErrorCodes.EmailAlreadyRegistered, "An account with this email already exists.", 409);
        }

        var language = NormalizeLanguage(request.PreferredLanguage);
        var now = _clock.GetUtcNow().UtcDateTime;
        var user = new User
        {
            Email = email,
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Role = UserRole.Customer,
            PreferredLanguage = language,
            EmailVerified = false,
            IsActive = true,
            CreatedAt = now
        };
        user.PasswordHash = _passwordHasher.Hash(user, request.Password);
        _users.Add(user);
        await _uow.SaveChangesAsync(cancellationToken);

        var raw = await IssueOneTimeTokenAsync(user, UserTokenType.EmailVerify, now.AddHours(_tokenLifetime.EmailVerificationHours), cancellationToken);
        _emails.SendEmailVerification(user.Email, user.FirstName, raw, user.PreferredLanguage);
    }

    public async Task VerifyEmailAsync(string rawToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawToken))
        {
            throw new BusinessException(AuthErrorCodes.InvalidOrExpiredToken, "The verification link is invalid or has expired.");
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        var hash = _tokenHasher.Hash(rawToken.Trim());
        var token = await _tokens.FindByHashForUpdateAsync(hash, UserTokenType.EmailVerify, cancellationToken);
        if (token is null)
        {
            throw new BusinessException(AuthErrorCodes.InvalidOrExpiredToken, "The verification link is invalid or has expired.");
        }

        var user = await _users.GetByIdForUpdateAsync(token.UserId, cancellationToken)
            ?? throw new BusinessException(AuthErrorCodes.InvalidOrExpiredToken, "The verification link is invalid or has expired.");

        // Idempotent: second click / React StrictMode double-mount should still succeed once verified.
        if (user.EmailVerified)
        {
            if (token.UsedAt is null)
            {
                token.UsedAt = now;
                await _uow.SaveChangesAsync(cancellationToken);
            }

            return;
        }

        if (token.UsedAt is not null || token.ExpiresAt <= now)
        {
            throw new BusinessException(AuthErrorCodes.InvalidOrExpiredToken, "The verification link is invalid or has expired.");
        }

        token.UsedAt = now;
        user.EmailVerified = true;
        user.EmailVerifiedAt = now;
        await _uow.SaveChangesAsync(cancellationToken);
    }

    public async Task ResendVerificationAsync(string email, CancellationToken cancellationToken = default)
    {
        var normalized = EmailNormalizer.Normalize(email);

        // Per-email gate before any token work or Hangfire enqueue.
        if (!_attemptGate.TryAcquire(
                $"resend:{normalized}",
                _rateLimits.ResendVerificationPerEmailPerMinute,
                TimeSpan.FromMinutes(1)))
        {
            throw new BusinessException(
                AuthErrorCodes.RateLimited,
                "Too many verification emails. Please wait before trying again.",
                429);
        }

        var user = await _users.GetByEmailForUpdateAsync(normalized, cancellationToken);
        if (user is null || user.IsDeleted || !user.IsActive || user.EmailVerified)
        {
            return;
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        await _tokens.InvalidateUnusedTokensAsync(user.Id, UserTokenType.EmailVerify, now, cancellationToken);
        var raw = await IssueOneTimeTokenAsync(user, UserTokenType.EmailVerify, now.AddHours(_tokenLifetime.EmailVerificationHours), cancellationToken);
        _emails.SendEmailVerification(user.Email, user.FirstName, raw, user.PreferredLanguage);
    }

    public async Task<AuthTokensResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var email = EmailNormalizer.Normalize(request.Email);
        var user = await _users.GetByEmailForUpdateAsync(email, cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;

        if (user is null || user.IsDeleted)
        {
            throw new BusinessException(AuthErrorCodes.InvalidCredentials, "Invalid email or password.", 401);
        }

        if (user.LockoutEnd is not null && user.LockoutEnd > now)
        {
            throw new BusinessException(AuthErrorCodes.AccountLocked, "Account is temporarily locked. Try again later.", 423);
        }

        if (!user.IsActive)
        {
            throw new BusinessException(AuthErrorCodes.AccountDisabled, "This account has been disabled.", 403);
        }

        if (!_passwordHasher.Verify(user, user.PasswordHash, request.Password))
        {
            user.FailedLoginCount += 1;
            if (user.FailedLoginCount >= _lockout.MaxFailedAttempts)
            {
                user.LockoutEnd = now.AddMinutes(_lockout.LockoutMinutes);
                user.FailedLoginCount = 0;
                await _uow.SaveChangesAsync(cancellationToken);
                throw new BusinessException(AuthErrorCodes.AccountLocked, "Account is temporarily locked. Try again later.", 423);
            }

            await _uow.SaveChangesAsync(cancellationToken);
            throw new BusinessException(AuthErrorCodes.InvalidCredentials, "Invalid email or password.", 401);
        }

        if (!user.EmailVerified)
        {
            throw new BusinessException(AuthErrorCodes.EmailNotVerified, "Please verify your email before logging in.", 403);
        }

        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        return await IssueSessionAsync(user, cancellationToken);
    }

    public async Task<AuthTokensResult> RefreshAsync(string? rawRefreshToken, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            throw new BusinessException(AuthErrorCodes.RefreshTokenInvalid, "Refresh token is missing.", 401);
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        var hash = _tokenHasher.Hash(rawRefreshToken);
        var existing = await _tokens.FindByHashForUpdateAsync(hash, UserTokenType.RefreshToken, cancellationToken);
        if (existing is null || existing.ExpiresAt <= now)
        {
            throw new BusinessException(AuthErrorCodes.RefreshTokenInvalid, "Refresh token is invalid or expired.", 401);
        }

        var user = await _users.GetByIdForUpdateAsync(existing.UserId, cancellationToken);
        if (user is null || user.IsDeleted || !user.IsActive)
        {
            throw new BusinessException(AuthErrorCodes.RefreshTokenInvalid, "Refresh token is invalid or expired.", 401);
        }

        if (existing.UsedAt is not null)
        {
            var graceEnd = existing.UsedAt.Value.AddSeconds(_refreshOptions.ReuseGraceSeconds);
            if (now <= graceEnd)
            {
                _logger.LogWarning("Refresh token replay within grace window for user {UserId}; rejecting without full revoke.", user.Id);
                throw new BusinessException(AuthErrorCodes.RefreshTokenInvalid, "Refresh token already used.", 401);
            }

            _logger.LogWarning("Refresh token reuse detected for user {UserId}; revoking all refresh tokens.", user.Id);
            await _tokens.RevokeAllRefreshTokensAsync(user.Id, now, cancellationToken);
            await _uow.SaveChangesAsync(cancellationToken);
            throw new BusinessException(AuthErrorCodes.RefreshTokenReused, "Refresh token reuse detected. Please sign in again.", 401);
        }

        existing.UsedAt = now;
        var session = await IssueSessionAsync(user, cancellationToken, existing);
        return session;
    }

    public async Task LogoutAsync(string? rawRefreshToken, CancellationToken cancellationToken = default)
    {
        var now = _clock.GetUtcNow().UtcDateTime;
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
        {
            return;
        }

        var hash = _tokenHasher.Hash(rawRefreshToken);
        var existing = await _tokens.FindByHashForUpdateAsync(hash, UserTokenType.RefreshToken, cancellationToken);
        if (existing is null)
        {
            return;
        }

        await _tokens.RevokeAllRefreshTokensAsync(existing.UserId, now, cancellationToken);
        await _uow.SaveChangesAsync(cancellationToken);
    }

    public async Task ForgotPasswordAsync(string email, CancellationToken cancellationToken = default)
    {
        var normalized = EmailNormalizer.Normalize(email);

        if (!_attemptGate.TryAcquire(
                $"forgot:{normalized}",
                _rateLimits.ForgotPasswordPerEmailPerMinute,
                TimeSpan.FromMinutes(1)))
        {
            throw new BusinessException(
                AuthErrorCodes.RateLimited,
                "Too many password reset requests. Please wait before trying again.",
                429);
        }

        var user = await _users.GetByEmailForUpdateAsync(normalized, cancellationToken);
        if (user is null || user.IsDeleted || !user.IsActive)
        {
            return;
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        if (user.LockoutEnd is not null && user.LockoutEnd > now)
        {
            return;
        }

        await _tokens.InvalidateUnusedTokensAsync(user.Id, UserTokenType.PasswordReset, now, cancellationToken);
        var raw = await IssueOneTimeTokenAsync(user, UserTokenType.PasswordReset, now.AddHours(_tokenLifetime.PasswordResetHours), cancellationToken);
        _emails.SendPasswordReset(user.Email, user.FirstName, raw, user.PreferredLanguage);
    }

    public async Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken = default)
    {
        var now = _clock.GetUtcNow().UtcDateTime;
        var hash = _tokenHasher.Hash(request.Token);
        var token = await _tokens.FindByHashForUpdateAsync(hash, UserTokenType.PasswordReset, cancellationToken);
        if (token is null || token.UsedAt is not null || token.ExpiresAt <= now)
        {
            throw new BusinessException(AuthErrorCodes.InvalidOrExpiredToken, "The reset link is invalid or has expired.");
        }

        var user = await _users.GetByIdForUpdateAsync(token.UserId, cancellationToken)
            ?? throw new BusinessException(AuthErrorCodes.InvalidOrExpiredToken, "The reset link is invalid or has expired.");

        token.UsedAt = now;
        user.PasswordHash = _passwordHasher.Hash(user, request.NewPassword);
        user.FailedLoginCount = 0;
        user.LockoutEnd = null;
        await _tokens.RevokeAllRefreshTokensAsync(user.Id, now, cancellationToken);
        await _uow.SaveChangesAsync(cancellationToken);
    }

    public async Task ChangePasswordAsync(int userId, ChangePasswordRequest request, CancellationToken cancellationToken = default)
    {
        var user = await _users.GetByIdForUpdateAsync(userId, cancellationToken)
            ?? throw new NotFoundException();

        if (!_passwordHasher.Verify(user, user.PasswordHash, request.CurrentPassword))
        {
            throw new BusinessException(AuthErrorCodes.InvalidCredentials, "Current password is incorrect.", 400);
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        user.PasswordHash = _passwordHasher.Hash(user, request.NewPassword);
        await _tokens.RevokeAllRefreshTokensAsync(user.Id, now, cancellationToken);
        await _uow.SaveChangesAsync(cancellationToken);
    }

    public async Task<AuthUserDto> GetMeAsync(int userId, CancellationToken cancellationToken = default)
    {
        var user = await _users.GetByIdAsync(userId, cancellationToken)
            ?? throw new NotFoundException();
        return MapUser(user);
    }

    private async Task<AuthTokensResult> IssueSessionAsync(User user, CancellationToken cancellationToken, UserToken? replaced = null)
    {
        var now = _clock.GetUtcNow().UtcDateTime;
        var expires = now.AddDays(_jwtOptions.RefreshTokenDays);
        var raw = _tokenHasher.CreateRawToken();
        var refresh = new UserToken
        {
            UserId = user.Id,
            Type = UserTokenType.RefreshToken,
            TokenHash = _tokenHasher.Hash(raw),
            ExpiresAt = expires,
            CreatedAt = now
        };
        _tokens.Add(refresh);
        await _uow.SaveChangesAsync(cancellationToken);

        if (replaced is not null)
        {
            replaced.ReplacedByTokenId = refresh.Id;
            await _uow.SaveChangesAsync(cancellationToken);
        }

        return new AuthTokensResult(_jwt.CreateAccessToken(user), raw, expires, MapUser(user));
    }

    private async Task<string> IssueOneTimeTokenAsync(User user, UserTokenType type, DateTime expiresAt, CancellationToken cancellationToken)
    {
        var now = _clock.GetUtcNow().UtcDateTime;
        var raw = _tokenHasher.CreateRawToken();
        _tokens.Add(new UserToken
        {
            UserId = user.Id,
            Type = type,
            TokenHash = _tokenHasher.Hash(raw),
            ExpiresAt = expiresAt,
            CreatedAt = now
        });
        await _uow.SaveChangesAsync(cancellationToken);
        return raw;
    }

    private string NormalizeLanguage(string? language)
    {
        if (string.IsNullOrWhiteSpace(language))
        {
            return _localization.DefaultCulture;
        }

        var normalized = language.Trim().ToLowerInvariant();
        return _localization.SupportedCultures.Contains(normalized, StringComparer.OrdinalIgnoreCase)
            ? normalized
            : _localization.DefaultCulture;
    }

    private static AuthUserDto MapUser(User user) => new(
        user.Id,
        user.Email,
        user.FirstName,
        user.LastName,
        user.Role == UserRole.Admin ? Roles.Admin : Roles.Customer,
        user.PreferredLanguage,
        user.EmailVerified);
}

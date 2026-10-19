using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Auth;
using Mebel.Application.Features.Auth.Dtos;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Mebel.Application.Common.Security;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace Mebel.Application.Tests.Auth;

public sealed class AuthServiceTests
{
    private readonly FakeUserRepository _users = new();
    private readonly FakeUserTokenRepository _tokens = new();
    private readonly FakeUnitOfWork _uow = new();
    private readonly FakePasswordHasher _passwords = new();
    private readonly FakeTokenHasher _tokenHasher = new();
    private readonly FakeJwt _jwt = new();
    private readonly FakeAuthEmail _emails = new();
    private readonly FakeTimeProvider _clock = new(DateTimeOffset.Parse("2026-10-19T12:00:00Z"));
    private readonly AuthAttemptGate _attemptGate;

    public AuthServiceTests()
    {
        _attemptGate = new AuthAttemptGate(_clock);
    }

    private AuthService CreateSut(
        AuthLockoutOptions? lockout = null,
        RefreshTokenOptions? refresh = null,
        RateLimitOptions? rateLimits = null)
    {
        return new AuthService(
            _users,
            _tokens,
            _uow,
            _passwords,
            _tokenHasher,
            _jwt,
            _emails,
            _attemptGate,
            _clock,
            Options.Create(new JwtOptions { SigningKey = "test-signing-key-at-least-32-chars!!", AccessTokenMinutes = 15, RefreshTokenDays = 14 }),
            Options.Create(lockout ?? new AuthLockoutOptions { MaxFailedAttempts = 3, LockoutMinutes = 15 }),
            Options.Create(refresh ?? new RefreshTokenOptions { ReuseGraceSeconds = 30 }),
            Options.Create(new TokenLifetimeOptions { EmailVerificationHours = 24, PasswordResetHours = 2 }),
            Options.Create(new LocalizationOptions()),
            Options.Create(rateLimits ?? new RateLimitOptions
            {
                ResendVerificationPerEmailPerMinute = 1,
                ForgotPasswordPerEmailPerMinute = 1
            }),
            NullLogger<AuthService>.Instance);
    }

    [Fact]
    public async Task Login_WhenFailedAttemptsReachMax_LocksAccount()
    {
        var user = SeedVerifiedUser("a@x.com", "secret");
        var sut = CreateSut();

        for (var i = 0; i < 2; i++)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() =>
                sut.LoginAsync(new LoginRequest { Email = "A@x.com", Password = "wrong" }));
            Assert.Equal(AuthErrorCodes.InvalidCredentials, ex.Code);
        }

        var locked = await Assert.ThrowsAsync<BusinessException>(() =>
            sut.LoginAsync(new LoginRequest { Email = "a@x.com", Password = "wrong" }));
        Assert.Equal(AuthErrorCodes.AccountLocked, locked.Code);
        Assert.NotNull(user.LockoutEnd);
    }

    [Fact]
    public async Task Login_WhenLockoutExpired_AllowsLoginAgain()
    {
        var user = SeedVerifiedUser("b@x.com", "secret");
        user.LockoutEnd = _clock.GetUtcNow().UtcDateTime.AddMinutes(-1);
        user.FailedLoginCount = 0;
        var sut = CreateSut();

        var result = await sut.LoginAsync(new LoginRequest { Email = "b@x.com", Password = "secret" });
        Assert.Equal("access-token", result.AccessToken);
        Assert.Null(user.LockoutEnd);
    }

    [Fact]
    public async Task Refresh_WhenRotatedTokenReplayedAfterGrace_RevokesAllRefreshTokens()
    {
        var user = SeedVerifiedUser("c@x.com", "secret");
        var sut = CreateSut(refresh: new RefreshTokenOptions { ReuseGraceSeconds = 30 });
        var session = await sut.LoginAsync(new LoginRequest { Email = "c@x.com", Password = "secret" });
        var firstRefresh = session.RefreshTokenRaw;

        await sut.RefreshAsync(firstRefresh);
        Assert.Equal(2, _tokens.Items.Count(t => t.Type == UserTokenType.RefreshToken));

        _clock.Advance(TimeSpan.FromSeconds(31));
        var reused = await Assert.ThrowsAsync<BusinessException>(() => sut.RefreshAsync(firstRefresh));
        Assert.Equal(AuthErrorCodes.RefreshTokenReused, reused.Code);
        Assert.All(
            _tokens.Items.Where(t => t.Type == UserTokenType.RefreshToken && t.UserId == user.Id),
            t => Assert.NotNull(t.UsedAt));
    }

    [Fact]
    public async Task Refresh_WhenRotatedTokenReplayedWithinGrace_DoesNotRevokeAll()
    {
        SeedVerifiedUser("d@x.com", "secret");
        var sut = CreateSut(refresh: new RefreshTokenOptions { ReuseGraceSeconds = 30 });
        var session = await sut.LoginAsync(new LoginRequest { Email = "d@x.com", Password = "secret" });
        var firstRefresh = session.RefreshTokenRaw;
        await sut.RefreshAsync(firstRefresh);

        var activeBefore = _tokens.Items.Count(t => t.Type == UserTokenType.RefreshToken && t.UsedAt is null);
        var ex = await Assert.ThrowsAsync<BusinessException>(() => sut.RefreshAsync(firstRefresh));
        Assert.Equal(AuthErrorCodes.RefreshTokenInvalid, ex.Code);
        var activeAfter = _tokens.Items.Count(t => t.Type == UserTokenType.RefreshToken && t.UsedAt is null);
        Assert.Equal(activeBefore, activeAfter);
    }

    [Fact]
    public async Task Register_NormalizesEmail_AndRejectsDuplicateCase()
    {
        var sut = CreateSut();
        await sut.RegisterAsync(new RegisterRequest
        {
            FirstName = "A",
            LastName = "B",
            Email = "  Mix@Example.COM ",
            Password = "Password1!"
        });

        var dup = await Assert.ThrowsAsync<BusinessException>(() => sut.RegisterAsync(new RegisterRequest
        {
            FirstName = "C",
            LastName = "D",
            Email = "mix@example.com",
            Password = "Password1!"
        }));
        Assert.Equal(AuthErrorCodes.EmailAlreadyRegistered, dup.Code);
        Assert.Equal("mix@example.com", _users.Items.Single().Email);
    }

    [Fact]
    public async Task ResendVerification_WhenCalledRapidly_IsThrottledBeforeEmail()
    {
        var sut = CreateSut(rateLimits: new RateLimitOptions { ResendVerificationPerEmailPerMinute = 1 });
        await sut.RegisterAsync(new RegisterRequest
        {
            FirstName = "A",
            LastName = "B",
            Email = "throttle@example.com",
            Password = "Password1!"
        });
        Assert.Equal(1, _emails.VerificationCount);

        await sut.ResendVerificationAsync("throttle@example.com");
        Assert.Equal(2, _emails.VerificationCount);

        var throttled = await Assert.ThrowsAsync<BusinessException>(() =>
            sut.ResendVerificationAsync("throttle@example.com"));
        Assert.Equal(AuthErrorCodes.RateLimited, throttled.Code);
        Assert.Equal(429, throttled.StatusCode);
        Assert.Equal(2, _emails.VerificationCount);

        // Still throttled a few seconds later within the same minute window.
        _clock.Advance(TimeSpan.FromSeconds(10));
        var still = await Assert.ThrowsAsync<BusinessException>(() =>
            sut.ResendVerificationAsync("Throttle@Example.com"));
        Assert.Equal(AuthErrorCodes.RateLimited, still.Code);
        Assert.Equal(2, _emails.VerificationCount);
    }

    [Fact]
    public async Task VerifyEmail_IsIdempotent_WhenCalledTwiceWithSameToken()
    {
        var sut = CreateSut();
        await sut.RegisterAsync(new RegisterRequest
        {
            FirstName = "A",
            LastName = "B",
            Email = "verify@example.com",
            Password = "Password1!"
        });
        var raw = _emails.LastVerificationToken;
        Assert.False(string.IsNullOrEmpty(raw));
        Assert.False(_users.Items.Single().EmailVerified);

        await sut.VerifyEmailAsync(raw);
        Assert.True(_users.Items.Single().EmailVerified);

        // Second call (StrictMode / double-click) must not throw.
        await sut.VerifyEmailAsync(raw);
        Assert.True(_users.Items.Single().EmailVerified);
    }

    private User SeedVerifiedUser(string email, string password)
    {
        var user = new User
        {
            Id = _users.Items.Count + 1,
            Email = email,
            FirstName = "Test",
            LastName = "User",
            Role = UserRole.Customer,
            PreferredLanguage = "en",
            EmailVerified = true,
            EmailVerifiedAt = _clock.GetUtcNow().UtcDateTime,
            IsActive = true,
            CreatedAt = _clock.GetUtcNow().UtcDateTime,
            PasswordHash = "hash:" + password
        };
        _users.Items.Add(user);
        return user;
    }

    private sealed class FakeUserRepository : IUserRepository
    {
        public List<User> Items { get; } = [];
        public Task<User?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
            => Task.FromResult(Items.FirstOrDefault(u => u.Id == id && !u.IsDeleted));
        public Task<User?> GetByIdForUpdateAsync(int id, CancellationToken cancellationToken = default) => GetByIdAsync(id, cancellationToken);
        public Task<User?> GetByEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default)
            => Task.FromResult(Items.FirstOrDefault(u => u.Email == normalizedEmail && !u.IsDeleted));
        public Task<User?> GetByEmailForUpdateAsync(string normalizedEmail, CancellationToken cancellationToken = default)
            => GetByEmailAsync(normalizedEmail, cancellationToken);
        public Task<bool> EmailExistsAsync(string normalizedEmail, CancellationToken cancellationToken = default)
            => Task.FromResult(Items.Any(u => u.Email == normalizedEmail && !u.IsDeleted));
        public void Add(User user)
        {
            user.Id = Items.Count + 1;
            Items.Add(user);
        }
    }

    private sealed class FakeUserTokenRepository : IUserTokenRepository
    {
        public List<UserToken> Items { get; } = [];
        private int _nextId = 1;

        public Task<UserToken?> FindByHashAsync(string tokenHash, UserTokenType type, CancellationToken cancellationToken = default)
            => Task.FromResult(Items.FirstOrDefault(t => t.TokenHash == tokenHash && t.Type == type));
        public Task<UserToken?> FindByHashForUpdateAsync(string tokenHash, UserTokenType type, CancellationToken cancellationToken = default)
            => FindByHashAsync(tokenHash, type, cancellationToken);
        public void Add(UserToken token)
        {
            token.Id = _nextId++;
            Items.Add(token);
        }
        public Task RevokeAllRefreshTokensAsync(int userId, DateTime utcNow, CancellationToken cancellationToken = default)
        {
            foreach (var t in Items.Where(t => t.UserId == userId && t.Type == UserTokenType.RefreshToken && t.UsedAt is null))
            {
                t.UsedAt = utcNow;
            }
            return Task.CompletedTask;
        }
        public Task InvalidateUnusedTokensAsync(int userId, UserTokenType type, DateTime utcNow, CancellationToken cancellationToken = default)
        {
            foreach (var t in Items.Where(t => t.UserId == userId && t.Type == type && t.UsedAt is null))
            {
                t.UsedAt = utcNow;
            }
            return Task.CompletedTask;
        }
    }

    private sealed class FakeUnitOfWork : IUnitOfWork
    {
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(1);
        public Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken cancellationToken = default) => action(cancellationToken);
    }

    private sealed class FakePasswordHasher : IPasswordHasher
    {
        public string Hash(User user, string password) => "hash:" + password;
        public bool Verify(User user, string hashedPassword, string providedPassword) => hashedPassword == "hash:" + providedPassword;
    }

    private sealed class FakeTokenHasher : ITokenHasher
    {
        private int _n;
        public string Hash(string rawToken) => "h:" + rawToken;
        public string CreateRawToken() => "raw-" + (++_n);
    }

    private sealed class FakeJwt : IJwtTokenService
    {
        public string CreateAccessToken(User user) => "access-token";
    }

    private sealed class FakeAuthEmail : IAuthEmailSender
    {
        public int VerificationCount { get; private set; }
        public int ResetCount { get; private set; }
        public string? LastVerificationToken { get; private set; }
        public void SendEmailVerification(string toEmail, string firstName, string rawToken, string language)
        {
            VerificationCount++;
            LastVerificationToken = rawToken;
        }
        public void SendPasswordReset(string toEmail, string firstName, string rawToken, string language) => ResetCount++;
    }

    private sealed class FakeTimeProvider : TimeProvider
    {
        private DateTimeOffset _now;
        public FakeTimeProvider(DateTimeOffset now) => _now = now;
        public override DateTimeOffset GetUtcNow() => _now;
        public void Advance(TimeSpan by) => _now += by;
    }
}

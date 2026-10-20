using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Users;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Mebel.Infrastructure.Persistence;
using Mebel.Infrastructure.Persistence.Services.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Api.Tests;

public sealed class AdminUsersAndCleanupTests
{
    [Fact]
    public async Task SoftDelete_AnonymizesUser_RemovesAddressesAndTokens_KeepsOrders()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await using (var seed = CreateDb(dbName))
        {
            seed.Users.Add(new User
            {
                Id = 1,
                Email = "admin@example.com",
                PasswordHash = "x",
                FirstName = "Admin",
                LastName = "User",
                Role = UserRole.Admin,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
            });
            seed.Users.Add(new User
            {
                Id = 2,
                Email = "buyer@example.com",
                PasswordHash = "secret",
                FirstName = "Buyer",
                LastName = "One",
                Phone = "+38970123456",
                Role = UserRole.Customer,
                IsActive = true,
                EmailVerified = true,
                CreatedAt = DateTime.UtcNow,
            });
            seed.Settlements.Add(new Settlement
            {
                Id = 1,
                Name = "Skopje",
                Municipality = "Skopje",
                IsActive = true,
            });
            seed.Addresses.Add(new Address
            {
                Id = 1,
                UserId = 2,
                FirstName = "Buyer",
                LastName = "One",
                Phone = "+38970123456",
                SettlementId = 1,
            });
            seed.UserTokens.Add(new UserToken
            {
                Id = 1,
                UserId = 2,
                Type = UserTokenType.RefreshToken,
                TokenHash = "tok",
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                CreatedAt = DateTime.UtcNow,
            });
            seed.Orders.Add(new Order
            {
                Id = 10,
                OrderNumber = "2026-10-20-1",
                UserId = 2,
                TrackingToken = Guid.NewGuid(),
                Status = OrderStatus.InProcess,
                PaymentStatus = PaymentStatus.Pending,
                PaymentMethod = PaymentMethod.COD,
                DeliveryMethod = DeliveryMethod.Pickup,
                Subtotal = 100,
                Total = 100,
                Currency = "MKD",
                PreferredLanguage = "en",
                CreatedAt = DateTime.UtcNow,
            });
            await seed.SaveChangesAsync();
        }

        await using var db = CreateDb(dbName);
        var sut = new AdminUserService(db, Options.Create(new PagingOptions()));
        await sut.SoftDeleteAsync(userId: 2, actingAdminUserId: 1);

        await using var verify = CreateDb(dbName);
        var user = await verify.Users.AsNoTracking().SingleAsync(u => u.Id == 2);
        Assert.True(user.IsDeleted);
        Assert.False(user.IsActive);
        Assert.Equal("deleted-2@deleted.invalid", user.Email);
        Assert.Equal(string.Empty, user.PasswordHash);
        Assert.Empty(await verify.Addresses.AsNoTracking().Where(a => a.UserId == 2).ToListAsync());
        Assert.Empty(await verify.UserTokens.AsNoTracking().Where(t => t.UserId == 2).ToListAsync());
        var order = await verify.Orders.AsNoTracking().SingleAsync(o => o.Id == 10);
        Assert.Equal(2, order.UserId);

        // Original email free for re-register (filtered unique ignores deleted).
        Assert.False(await verify.Users.AsNoTracking()
            .AnyAsync(u => !u.IsDeleted && u.Email == "buyer@example.com"));
    }

    [Fact]
    public async Task SoftDelete_Self_ThrowsCannotModifySelf()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await using (var seed = CreateDb(dbName))
        {
            seed.Users.Add(new User
            {
                Id = 1,
                Email = "admin@example.com",
                PasswordHash = "x",
                FirstName = "Admin",
                LastName = "User",
                Role = UserRole.Admin,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
            });
            await seed.SaveChangesAsync();
        }

        await using var db = CreateDb(dbName);
        var sut = new AdminUserService(db, Options.Create(new PagingOptions()));
        var ex = await Assert.ThrowsAsync<BusinessException>(() =>
            sut.SoftDeleteAsync(userId: 1, actingAdminUserId: 1));
        Assert.Equal(UserErrorCodes.CannotModifySelf, ex.Code);
    }

    [Fact]
    public async Task SetOrderingBlocked_UpdatesFlag()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await using (var seed = CreateDb(dbName))
        {
            seed.Users.Add(new User
            {
                Id = 1,
                Email = "admin@example.com",
                PasswordHash = "x",
                FirstName = "Admin",
                LastName = "User",
                Role = UserRole.Admin,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
            });
            seed.Users.Add(new User
            {
                Id = 2,
                Email = "buyer@example.com",
                PasswordHash = "x",
                FirstName = "Buyer",
                LastName = "One",
                Role = UserRole.Customer,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
            });
            await seed.SaveChangesAsync();
        }

        await using var db = CreateDb(dbName);
        var sut = new AdminUserService(db, Options.Create(new PagingOptions()));
        var updated = await sut.SetOrderingBlockedAsync(2, actingAdminUserId: 1, isOrderingBlocked: true);
        Assert.True(updated.IsOrderingBlocked);

        await using var verify = CreateDb(dbName);
        Assert.True(await verify.Users.AsNoTracking().Where(u => u.Id == 2).Select(u => u.IsOrderingBlocked).SingleAsync());
    }

    [Fact]
    public async Task Cleanup_PurgesExpiredTokensAndSessions_NullsOrderGuestSessionId()
    {
        var dbName = Guid.NewGuid().ToString("N");
        var now = new DateTimeOffset(2026, 10, 20, 12, 0, 0, TimeSpan.Zero);
        await using (var seed = CreateDb(dbName))
        {
            seed.Users.Add(new User
            {
                Id = 1,
                Email = "a@example.com",
                PasswordHash = "x",
                FirstName = "A",
                LastName = "B",
                Role = UserRole.Customer,
                IsActive = true,
                CreatedAt = now.UtcDateTime,
            });
            seed.GuestSessions.Add(new GuestSession
            {
                Id = 5,
                TokenHash = "old",
                CreatedAt = now.UtcDateTime.AddDays(-10),
                ExpiresAt = now.UtcDateTime.AddDays(-1),
            });
            seed.GuestSessions.Add(new GuestSession
            {
                Id = 6,
                TokenHash = "live",
                CreatedAt = now.UtcDateTime,
                ExpiresAt = now.UtcDateTime.AddDays(7),
            });
            seed.Orders.Add(new Order
            {
                Id = 1,
                OrderNumber = "2026-10-20-1",
                GuestSessionId = 5,
                GuestEmail = "g@example.com",
                GuestPhone = "+38970000000",
                TrackingToken = Guid.NewGuid(),
                Status = OrderStatus.Completed,
                PaymentStatus = PaymentStatus.Paid,
                PaymentMethod = PaymentMethod.COD,
                DeliveryMethod = DeliveryMethod.Pickup,
                Subtotal = 10,
                Total = 10,
                Currency = "MKD",
                PreferredLanguage = "en",
                CreatedAt = now.UtcDateTime.AddDays(-2),
            });
            seed.UserTokens.Add(new UserToken
            {
                Id = 1,
                UserId = 1,
                Type = UserTokenType.RefreshToken,
                TokenHash = "expired",
                ExpiresAt = now.UtcDateTime.AddMinutes(-1),
                CreatedAt = now.UtcDateTime.AddDays(-1),
            });
            seed.UserTokens.Add(new UserToken
            {
                Id = 2,
                UserId = 1,
                Type = UserTokenType.RefreshToken,
                TokenHash = "valid",
                ExpiresAt = now.UtcDateTime.AddDays(1),
                CreatedAt = now.UtcDateTime,
            });
            await seed.SaveChangesAsync();
        }

        await using var db = CreateDb(dbName);
        var clock = new FakeTimeProvider(now);
        await new CleanupService(db, clock).CleanupExpiredAsync();

        await using var verify = CreateDb(dbName);
        Assert.False(await verify.GuestSessions.AsNoTracking().AnyAsync(s => s.Id == 5));
        Assert.True(await verify.GuestSessions.AsNoTracking().AnyAsync(s => s.Id == 6));
        Assert.Null(await verify.Orders.AsNoTracking().Where(o => o.Id == 1).Select(o => o.GuestSessionId).SingleAsync());
        Assert.False(await verify.UserTokens.AsNoTracking().AnyAsync(t => t.Id == 1));
        Assert.True(await verify.UserTokens.AsNoTracking().AnyAsync(t => t.Id == 2));
    }

    private static AppDbContext CreateDb(string name)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(name)
            .UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking)
            .Options;
        return new AppDbContext(options);
    }

    private sealed class FakeTimeProvider : TimeProvider
    {
        private readonly DateTimeOffset _utcNow;

        public FakeTimeProvider(DateTimeOffset utcNow) => _utcNow = utcNow;

        public override DateTimeOffset GetUtcNow() => _utcNow;
    }
}

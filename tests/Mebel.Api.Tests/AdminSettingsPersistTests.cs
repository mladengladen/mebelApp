using Mebel.Application.Common.Constants;
using Mebel.Application.Features.Settings;
using Mebel.Domain.Entities;
using Mebel.Infrastructure.Persistence;
using Mebel.Infrastructure.Persistence.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Api.Tests;

/// <summary>
/// Reproduces the Phase 6 bug: global NoTracking meant Setting.Value edits never persisted.
/// </summary>
public sealed class AdminSettingsPersistTests
{
    [Fact]
    public async Task UpdateAsync_AllowStorePickupFalse_RoundTripsWithNoTrackingDefault()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await using (var seed = CreateDb(dbName))
        {
            seed.Settings.AddRange(
                new Setting { Key = SettingKeys.AllowStorePickup, Value = "true", UpdatedAt = DateTime.UtcNow },
                new Setting { Key = SettingKeys.CancellationWindowMinutes, Value = "60", UpdatedAt = DateTime.UtcNow },
                new Setting { Key = SettingKeys.DeliveryFee, Value = "300", UpdatedAt = DateTime.UtcNow },
                new Setting { Key = SettingKeys.FreeDeliveryThreshold, Value = "5000", UpdatedAt = DateTime.UtcNow },
                new Setting { Key = SettingKeys.MinimumOrderAmount, Value = "500", UpdatedAt = DateTime.UtcNow },
                new Setting { Key = SettingKeys.VatRatePercent, Value = "0", UpdatedAt = DateTime.UtcNow });
            await seed.SaveChangesAsync();
        }

        await using var db = CreateDb(dbName);
        var cache = new MemoryCache(new MemoryCacheOptions());
        var sut = new AdminSettingsService(db, cache, TimeProvider.System);

        var updated = await sut.UpdateAsync(new UpdateAdminSettingsRequest
        {
            AllowStorePickup = false,
            CancellationWindowMinutes = 15,
            DeliveryFee = "300",
            FreeDeliveryThreshold = "5000",
            MinimumOrderAmount = "500",
            VatRatePercent = "0",
        });

        Assert.False(updated.AllowStorePickup);
        Assert.Equal(15, updated.CancellationWindowMinutes);

        await using var verify = CreateDb(dbName);
        var pickup = await verify.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.AllowStorePickup)
            .Select(s => s.Value)
            .SingleAsync();
        var window = await verify.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.CancellationWindowMinutes)
            .Select(s => s.Value)
            .SingleAsync();

        Assert.Equal("false", pickup);
        Assert.Equal("15", window);

        var again = await new AdminSettingsService(verify, cache, TimeProvider.System).GetAsync();
        Assert.False(again.AllowStorePickup);
        Assert.Equal(15, again.CancellationWindowMinutes);
    }

    private static AppDbContext CreateDb(string name)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(name)
            .UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking)
            .Options;
        return new AppDbContext(options);
    }
}

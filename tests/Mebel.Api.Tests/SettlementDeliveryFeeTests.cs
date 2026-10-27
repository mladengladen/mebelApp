using Mebel.Application.Common.Constants;
using Mebel.Application.Features.Settlements;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Mebel.Infrastructure.Persistence;
using Mebel.Infrastructure.Persistence.Services;
using Mebel.Infrastructure.Pricing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Api.Tests;

public sealed class SettlementDeliveryFeeTests
{
    [Fact]
    public async Task PriceOrder_UsesSettlementFee_WhenSet()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await SeedCatalogAsync(dbName, settlementFee: 450m);

        await using var db = CreateDb(dbName);
        var pricing = new PricingService(db, TimeProvider.System);
        var priced = await pricing.PriceOrderAsync(
            [(10, 1)],
            DeliveryMethod.Delivery,
            settlementId: 1);

        Assert.Equal(450m, priced.DeliveryFee);
        Assert.Equal(1450m, priced.Total);
    }

    [Fact]
    public async Task PriceOrder_FallsBackToGlobalFee_WhenSettlementFeeNull()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await SeedCatalogAsync(dbName, settlementFee: null);

        await using var db = CreateDb(dbName);
        var pricing = new PricingService(db, TimeProvider.System);
        var priced = await pricing.PriceOrderAsync(
            [(10, 1)],
            DeliveryMethod.Delivery,
            settlementId: 1);

        Assert.Equal(300m, priced.DeliveryFee);
    }

    [Fact]
    public async Task PriceOrder_FreeThreshold_ZerosSettlementFee()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await SeedCatalogAsync(dbName, settlementFee: 450m, freeThreshold: "500");

        await using var db = CreateDb(dbName);
        var pricing = new PricingService(db, TimeProvider.System);
        var priced = await pricing.PriceOrderAsync(
            [(10, 1)],
            DeliveryMethod.Delivery,
            settlementId: 1);

        Assert.Equal(0m, priced.DeliveryFee);
        Assert.Equal(1000m, priced.Total);
    }

    [Fact]
    public async Task AdminUpdate_PersistsFee_AndClearsActiveCache()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await using (var seed = CreateDb(dbName))
        {
            seed.Settlements.Add(new Settlement
            {
                Id = 1,
                Name = "Ohrid",
                Municipality = "Ohrid",
                IsActive = true,
                DeliveryFee = null,
            });
            await seed.SaveChangesAsync();
        }

        await using var db = CreateDb(dbName);
        var cache = new MemoryCache(new MemoryCacheOptions());
        cache.Set(SettlementsCacheKeys.ActiveList, new object());

        var sut = new AdminSettlementService(db, cache);
        var updated = await sut.UpdateAsync(1, new UpdateAdminSettlementRequest
        {
            IsActive = true,
            DeliveryFee = "550",
        });

        Assert.Equal(550m, updated.DeliveryFee);
        Assert.False(cache.TryGetValue(SettlementsCacheKeys.ActiveList, out _));

        await using var verify = CreateDb(dbName);
        var fee = await verify.Settlements.AsNoTracking()
            .Where(s => s.Id == 1)
            .Select(s => s.DeliveryFee)
            .SingleAsync();
        Assert.Equal(550m, fee);
    }

    private static async Task SeedCatalogAsync(
        string dbName,
        decimal? settlementFee,
        string freeThreshold = "0")
    {
        await using var seed = CreateDb(dbName);
        seed.Settings.AddRange(
            new Setting { Key = SettingKeys.DeliveryFee, Value = "300", UpdatedAt = DateTime.UtcNow },
            new Setting { Key = SettingKeys.FreeDeliveryThreshold, Value = freeThreshold, UpdatedAt = DateTime.UtcNow },
            new Setting { Key = SettingKeys.VatRatePercent, Value = "0", UpdatedAt = DateTime.UtcNow });
        seed.Settlements.Add(new Settlement
        {
            Id = 1,
            Name = "Bitola",
            IsActive = true,
            DeliveryFee = settlementFee,
        });
        seed.Categories.Add(new Category
        {
            Id = 1,
            Name = "Chairs",
            Slug = "chairs",
            IsActive = true,
            SortOrder = 1,
        });
        seed.Articles.Add(new Article
        {
            Id = 1,
            Name = "Chair",
            Slug = "chair",
            CategoryId = 1,
            Price = 1000m,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        });
        seed.ArticleVariants.Add(new ArticleVariant
        {
            Id = 10,
            ArticleId = 1,
            Sku = "CHAIR-1",
            IsActive = true,
            IsDefault = true,
        });
        await seed.SaveChangesAsync();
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

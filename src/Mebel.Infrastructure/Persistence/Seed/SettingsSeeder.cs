using Mebel.Application.Common.Constants;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class SettingsSeeder
{
    private readonly AppDbContext _db;

    public SettingsSeeder(AppDbContext db) => _db = db;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var defaults = new Dictionary<string, string>
        {
            [SettingKeys.DeliveryFee] = "300",
            [SettingKeys.FreeDeliveryThreshold] = "5000",
            [SettingKeys.MinimumOrderAmount] = "500",
            [SettingKeys.VatRatePercent] = "0",
            [SettingKeys.CancellationWindowMinutes] = "60",
            [SettingKeys.ReturnWindowDays] = "14",
            [SettingKeys.GuestSessionDays] = "7",
            [SettingKeys.PaymentTimeoutMinutes] = "30",
            [SettingKeys.AllowDeletedSlugReuse] = "true",
            [SettingKeys.LowStockThreshold] = "5",
            [SettingKeys.SellerCompanyName] = "Mebel DOO",
            [SettingKeys.SellerTaxNumber] = "MK1234567890",
            [SettingKeys.SellerAddress] = "Skopje, North Macedonia",
            [SettingKeys.StoreAddress] = "Ul. Partizanski Odredi 1, Skopje",
            [SettingKeys.ContactEmail] = "contact@mebel.local",
            [SettingKeys.ContactPhone] = "+38970123456",
            [SettingKeys.AllowStorePickup] = "true",
        };

        var existing = await _db.Settings.Select(s => s.Key).ToListAsync(cancellationToken);
        var now = DateTime.UtcNow;
        foreach (var (key, value) in defaults)
        {
            if (existing.Contains(key))
            {
                continue;
            }

            _db.Settings.Add(new Setting { Key = key, Value = value, UpdatedAt = now });
        }

        await _db.SaveChangesAsync(cancellationToken);
    }
}

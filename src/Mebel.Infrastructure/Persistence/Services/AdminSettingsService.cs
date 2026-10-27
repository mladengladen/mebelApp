using System.Globalization;
using Mebel.Application.Common.Constants;
using Mebel.Application.Features.Settings;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Infrastructure.Persistence.Services;

public sealed class AdminSettingsService : IAdminSettingsService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;
    private readonly TimeProvider _clock;

    public AdminSettingsService(AppDbContext db, IMemoryCache cache, TimeProvider clock)
    {
        _db = db;
        _cache = cache;
        _clock = clock;
    }

    public async Task<AdminSettingsResponse> GetAsync(CancellationToken cancellationToken = default)
    {
        var rows = await _db.Settings.AsNoTracking()
            .ToDictionaryAsync(s => s.Key, s => s.Value, cancellationToken);
        return Map(rows);
    }

    public async Task<AdminSettingsResponse> UpdateAsync(
        UpdateAdminSettingsRequest request,
        CancellationToken cancellationToken = default)
    {
        var now = _clock.GetUtcNow().UtcDateTime;
        var values = new Dictionary<string, string>
        {
            [SettingKeys.DeliveryFee] = NormalizeDecimal(request.DeliveryFee),
            [SettingKeys.FreeDeliveryThreshold] = NormalizeDecimal(request.FreeDeliveryThreshold),
            [SettingKeys.MinimumOrderAmount] = NormalizeDecimal(request.MinimumOrderAmount),
            [SettingKeys.VatRatePercent] = NormalizeDecimal(request.VatRatePercent),
            [SettingKeys.CancellationWindowMinutes] = request.CancellationWindowMinutes.ToString(CultureInfo.InvariantCulture),
            [SettingKeys.ReturnWindowDays] = request.ReturnWindowDays.ToString(CultureInfo.InvariantCulture),
            [SettingKeys.GuestSessionDays] = request.GuestSessionDays.ToString(CultureInfo.InvariantCulture),
            [SettingKeys.PaymentTimeoutMinutes] = request.PaymentTimeoutMinutes.ToString(CultureInfo.InvariantCulture),
            [SettingKeys.AllowDeletedSlugReuse] = request.AllowDeletedSlugReuse ? "true" : "false",
            [SettingKeys.LowStockThreshold] = request.LowStockThreshold.ToString(CultureInfo.InvariantCulture),
            [SettingKeys.AllowStorePickup] = request.AllowStorePickup ? "true" : "false",
            [SettingKeys.SellerCompanyName] = request.SellerCompanyName.Trim(),
            [SettingKeys.SellerTaxNumber] = request.SellerTaxNumber.Trim(),
            [SettingKeys.SellerAddress] = request.SellerAddress.Trim(),
            [SettingKeys.StoreAddress] = request.StoreAddress.Trim(),
            [SettingKeys.ContactEmail] = request.ContactEmail.Trim(),
            [SettingKeys.ContactPhone] = request.ContactPhone.Trim(),
        };

        // DbContext defaults to NoTracking — must track rows or Value edits are ignored by SaveChanges.
        var existing = await _db.Settings
            .AsTracking()
            .Where(s => values.Keys.Contains(s.Key))
            .ToListAsync(cancellationToken);

        foreach (var (key, value) in values)
        {
            var row = existing.FirstOrDefault(s => s.Key == key);
            if (row is null)
            {
                _db.Settings.Add(new Setting { Key = key, Value = value, UpdatedAt = now });
            }
            else if (!string.Equals(row.Value, value, StringComparison.Ordinal))
            {
                row.Value = value;
                row.UpdatedAt = now;
            }
        }

        await _db.SaveChangesAsync(cancellationToken);
        _cache.Remove(SettingsCacheKeys.PublicSettings);

        return await GetAsync(cancellationToken);
    }

    private static AdminSettingsResponse Map(IReadOnlyDictionary<string, string> rows) => new(
        Get(rows, SettingKeys.DeliveryFee, "0"),
        Get(rows, SettingKeys.FreeDeliveryThreshold, "0"),
        Get(rows, SettingKeys.MinimumOrderAmount, "0"),
        Get(rows, SettingKeys.VatRatePercent, "0"),
        GetInt(rows, SettingKeys.CancellationWindowMinutes, 60),
        GetInt(rows, SettingKeys.ReturnWindowDays, 14),
        GetInt(rows, SettingKeys.GuestSessionDays, 7),
        GetInt(rows, SettingKeys.PaymentTimeoutMinutes, 30),
        GetBool(rows, SettingKeys.AllowDeletedSlugReuse, true),
        GetInt(rows, SettingKeys.LowStockThreshold, 5),
        GetBool(rows, SettingKeys.AllowStorePickup, true),
        Get(rows, SettingKeys.SellerCompanyName),
        Get(rows, SettingKeys.SellerTaxNumber),
        Get(rows, SettingKeys.SellerAddress),
        Get(rows, SettingKeys.StoreAddress),
        Get(rows, SettingKeys.ContactEmail),
        Get(rows, SettingKeys.ContactPhone));

    private static string NormalizeDecimal(string raw)
    {
        if (!decimal.TryParse(raw, NumberStyles.Number, CultureInfo.InvariantCulture, out var d)
            && !decimal.TryParse(raw, NumberStyles.Number, CultureInfo.CurrentCulture, out d))
        {
            d = 0;
        }

        return d.ToString(CultureInfo.InvariantCulture);
    }

    private static string Get(IReadOnlyDictionary<string, string> rows, string key, string fallback = "")
        => rows.TryGetValue(key, out var value) ? value : fallback;

    private static int GetInt(IReadOnlyDictionary<string, string> rows, string key, int fallback)
        => rows.TryGetValue(key, out var value) && int.TryParse(value, out var n) ? n : fallback;

    private static bool GetBool(IReadOnlyDictionary<string, string> rows, string key, bool fallback)
    {
        if (!rows.TryGetValue(key, out var value) || string.IsNullOrWhiteSpace(value))
        {
            return fallback;
        }

        return value.Trim() switch
        {
            "1" => true,
            "0" => false,
            _ => bool.TryParse(value, out var b) ? b : fallback,
        };
    }
}

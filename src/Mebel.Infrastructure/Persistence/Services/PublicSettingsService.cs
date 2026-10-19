using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services;

public sealed class PublicSettingsService : IPublicSettingsService
{
    private readonly AppDbContext _db;
    private readonly IMemoryCache _cache;
    private readonly CacheOptions _cacheOptions;

    public PublicSettingsService(AppDbContext db, IMemoryCache cache, IOptions<CacheOptions> cacheOptions)
    {
        _db = db;
        _cache = cache;
        _cacheOptions = cacheOptions.Value;
    }

    public async Task<PublicSettingsResponse> GetAsync(CancellationToken cancellationToken = default)
    {
        return (await _cache.GetOrCreateAsync("public-settings", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(_cacheOptions.PublicSettingsMinutes);
            var keys = new[]
            {
                SettingKeys.DeliveryFee,
                SettingKeys.FreeDeliveryThreshold,
                SettingKeys.MinimumOrderAmount,
                SettingKeys.VatRatePercent,
                SettingKeys.StoreAddress,
                SettingKeys.ContactEmail,
                SettingKeys.ContactPhone,
                SettingKeys.SellerCompanyName,
                SettingKeys.SellerTaxNumber,
                SettingKeys.SellerAddress
            };
            var rows = await _db.Settings.AsNoTracking()
                .Where(s => keys.Contains(s.Key))
                .ToDictionaryAsync(s => s.Key, s => s.Value, cancellationToken);

            return new PublicSettingsResponse(
                Get(rows, SettingKeys.DeliveryFee),
                Get(rows, SettingKeys.FreeDeliveryThreshold),
                Get(rows, SettingKeys.MinimumOrderAmount),
                Get(rows, SettingKeys.VatRatePercent),
                Get(rows, SettingKeys.StoreAddress),
                Get(rows, SettingKeys.ContactEmail),
                Get(rows, SettingKeys.ContactPhone),
                Get(rows, SettingKeys.SellerCompanyName),
                Get(rows, SettingKeys.SellerTaxNumber),
                Get(rows, SettingKeys.SellerAddress));
        }))!;
    }

    private static string Get(IReadOnlyDictionary<string, string> rows, string key)
        => rows.TryGetValue(key, out var value) ? value : string.Empty;
}

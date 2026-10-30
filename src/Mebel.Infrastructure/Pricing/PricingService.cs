using Mebel.Application.Common.Constants;
using Mebel.Application.Features.Pricing;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Mebel.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Pricing;

public sealed class PricingService : IPricingService
{
    private readonly AppDbContext _db;
    private readonly TimeProvider _clock;

    public PricingService(AppDbContext db, TimeProvider clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<IReadOnlyDictionary<int, PriceDto>> GetVariantPricesAsync(
        IEnumerable<int> variantIds,
        CancellationToken cancellationToken = default)
    {
        var ids = variantIds.Distinct().ToList();
        if (ids.Count == 0)
        {
            return new Dictionary<int, PriceDto>();
        }

        var variants = await _db.ArticleVariants.AsNoTracking()
            .Where(v => ids.Contains(v.Id) && !v.IsDeleted)
            .Select(v => new { v.Id, v.ArticleId, Price = v.CustomPrice ?? v.Article.Price })
            .ToListAsync(cancellationToken);

        var articleIds = variants.Select(v => v.ArticleId).Distinct().ToList();
        var promos = await LoadApplicablePromotionsAsync(articleIds, cancellationToken);

        var result = new Dictionary<int, PriceDto>();
        foreach (var v in variants)
        {
            promos.TryGetValue(v.ArticleId, out var promo);
            result[v.Id] = ToPrice(v.Price, promo);
        }

        return result;
    }

    public async Task<IReadOnlyDictionary<int, ArticleCardPriceDto>> GetArticlePricesAsync(
        IEnumerable<int> articleIds,
        CancellationToken cancellationToken = default)
    {
        var ids = articleIds.Distinct().ToList();
        if (ids.Count == 0)
        {
            return new Dictionary<int, ArticleCardPriceDto>();
        }

        var variants = await _db.ArticleVariants.AsNoTracking()
            .Where(v => ids.Contains(v.ArticleId) && !v.IsDeleted && v.IsActive)
            .Select(v => new { v.Id, v.ArticleId, Price = v.CustomPrice ?? v.Article.Price })
            .ToListAsync(cancellationToken);

        var promos = await LoadApplicablePromotionsAsync(ids, cancellationToken);
        var result = new Dictionary<int, ArticleCardPriceDto>();

        foreach (var group in variants.GroupBy(v => v.ArticleId))
        {
            promos.TryGetValue(group.Key, out var promo);
            var priced = group.Select(v => ToPrice(v.Price, promo)).ToList();
            if (priced.Count == 0)
            {
                continue;
            }

            var lowest = priced.OrderBy(p => p.FinalPrice).ThenBy(p => p.OriginalPrice).First();
            var showFrom = priced.Select(p => p.FinalPrice).Distinct().Count() > 1;
            result[group.Key] = new ArticleCardPriceDto(group.Key, lowest, showFrom);
        }

        return result;
    }

    public async Task<OrderPricingDto> PriceOrderAsync(
        IEnumerable<(int VariantId, int Quantity)> items,
        DeliveryMethod deliveryMethod,
        int? settlementId = null,
        CancellationToken cancellationToken = default)
    {
        var list = items.ToList();
        var prices = await GetVariantPricesAsync(list.Select(i => i.VariantId), cancellationToken);
        var lines = new List<PricedLineDto>();
        foreach (var (variantId, qty) in list)
        {
            if (!prices.TryGetValue(variantId, out var unit))
            {
                continue;
            }

            var lineTotal = PriceCalculator.Round(unit.FinalPrice * qty);
            lines.Add(new PricedLineDto(variantId, qty, unit, lineTotal));
        }

        var subtotal = PriceCalculator.Round(lines.Sum(l => l.UnitPrice.OriginalPrice * l.Quantity));
        var afterDiscount = PriceCalculator.Round(lines.Sum(l => l.LineTotal));
        var discountTotal = PriceCalculator.Round(subtotal - afterDiscount);

        var settings = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.DeliveryFee
                        || s.Key == SettingKeys.FreeDeliveryThreshold
                        || s.Key == SettingKeys.VatRatePercent)
            .ToDictionaryAsync(s => s.Key, s => s.Value, cancellationToken);

        var deliveryFee = 0m;
        if (deliveryMethod == DeliveryMethod.Delivery)
        {
            var globalFee = ParseDecimal(settings, SettingKeys.DeliveryFee);
            var fee = globalFee;
            if (settlementId is int sid)
            {
                var settlementFee = await _db.Settlements.AsNoTracking()
                    .Where(s => s.Id == sid && s.IsActive)
                    .Select(s => s.DeliveryFee)
                    .FirstOrDefaultAsync(cancellationToken);
                if (settlementFee is decimal localFee)
                {
                    fee = localFee;
                }
            }

            var freeAt = ParseDecimal(settings, SettingKeys.FreeDeliveryThreshold);
            deliveryFee = freeAt > 0 && afterDiscount >= freeAt ? 0m : fee;
        }

        var total = PriceCalculator.Round(afterDiscount + deliveryFee);
        var vatRate = ParseDecimal(settings, SettingKeys.VatRatePercent);
        var vatAmount = vatRate <= 0
            ? 0m
            : PriceCalculator.Round(total - total / (1 + vatRate / 100m));

        return new OrderPricingDto(lines, afterDiscount, discountTotal, deliveryFee, total, vatRate, vatAmount);
    }

    private sealed record ApplicableDiscount(int PromotionId, DiscountType DiscountType, decimal Value);

    private async Task<Dictionary<int, ApplicableDiscount>> LoadApplicablePromotionsAsync(
        IReadOnlyList<int> articleIds,
        CancellationToken cancellationToken)
    {
        if (articleIds.Count == 0)
        {
            return new Dictionary<int, ApplicableDiscount>();
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        var rows = await _db.PromotionArticles.AsNoTracking()
            .Where(pa => articleIds.Contains(pa.ArticleId))
            .Join(
                _db.Promotions.AsNoTracking().Where(p =>
                    !p.IsDeleted
                    && p.Status == PromotionStatus.Active
                    && (!p.IsLimited || (p.StartDate <= now && p.EndDate >= now))),
                pa => pa.PromotionId,
                p => p.Id,
                (pa, p) => new { pa.ArticleId, pa.DiscountType, pa.Value, PromotionId = p.Id })
            .ToListAsync(cancellationToken);

        // One active promotion per article by business rule; discount comes from the link row.
        return rows
            .GroupBy(r => r.ArticleId)
            .ToDictionary(
                g => g.Key,
                g =>
                {
                    var first = g.First();
                    return new ApplicableDiscount(first.PromotionId, first.DiscountType, first.Value);
                });
    }

    private static PriceDto ToPrice(decimal originalPrice, ApplicableDiscount? discount)
        => discount is null
            ? PriceCalculator.Apply(originalPrice, null, 0, null)
            : PriceCalculator.Apply(originalPrice, discount.DiscountType, discount.Value, discount.PromotionId);

    private static decimal ParseDecimal(IReadOnlyDictionary<string, string> settings, string key)
        => settings.TryGetValue(key, out var raw) && decimal.TryParse(raw, out var v) ? v : 0m;
}

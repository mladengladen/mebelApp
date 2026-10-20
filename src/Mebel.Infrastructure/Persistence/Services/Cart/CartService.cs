using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Cart;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Orders;
using Mebel.Application.Features.Pricing;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Cart;

public sealed class CartService : ICartService
{
    private readonly AppDbContext _db;
    private readonly IPricingService _pricing;
    private readonly OrderAbuseOptions _abuse;

    public CartService(AppDbContext db, IPricingService pricing, IOptions<OrderAbuseOptions> abuse)
    {
        _db = db;
        _pricing = pricing;
        _abuse = abuse.Value;
    }

    public async Task<CartPriceResponse> PriceAsync(
        IReadOnlyList<CartLineRequest> items,
        DeliveryMethod deliveryMethod,
        int? settlementId = null,
        CancellationToken cancellationToken = default)
    {
        var merged = Merge(items);
        var (lines, _, _) = await BuildLinesAsync(merged, removeOnMismatch: false, cancellationToken);
        return await ToPriceResponseAsync(lines, deliveryMethod, settlementId, cancellationToken);
    }

    public async Task<CartValidateResponse> ValidateAsync(
        IReadOnlyList<CartLineRequest> items,
        DeliveryMethod deliveryMethod,
        int? userId,
        int? settlementId = null,
        CancellationToken cancellationToken = default)
    {
        if (userId is int uid)
        {
            var blocked = await _db.Users.AsNoTracking()
                .Where(u => u.Id == uid && !u.IsDeleted)
                .Select(u => u.IsOrderingBlocked)
                .FirstOrDefaultAsync(cancellationToken);
            if (blocked)
            {
                throw new BusinessException(OrderErrorCodes.OrderingBlocked, "Ordering is blocked for this account.", 403);
            }
        }

        var merged = Merge(items);
        if (merged.Count == 0)
        {
            return new CartValidateResponse(false, [], null, CartErrorCodes.CartEmpty);
        }

        var totalQty = merged.Sum(i => i.Quantity);
        if (totalQty > _abuse.MaxTotalQuantity
            || merged.Any(i => i.Quantity > _abuse.MaxQuantityPerLine || i.Quantity <= 0))
        {
            return new CartValidateResponse(false, [], null, CartErrorCodes.OrderQuantityLimitExceeded);
        }

        var (lines, removed, _) = await BuildLinesAsync(merged, removeOnMismatch: true, cancellationToken);
        if (removed.Count > 0)
        {
            var cart = lines.Count == 0
                ? null
                : await ToPriceResponseAsync(lines, deliveryMethod, settlementId, cancellationToken);
            return new CartValidateResponse(false, removed, cart, null);
        }

        var priced = await ToPriceResponseAsync(lines, deliveryMethod, settlementId, cancellationToken);
        if (!priced.MeetsMinimumOrder)
        {
            return new CartValidateResponse(false, [], priced, CartErrorCodes.MinimumOrderNotReached);
        }

        return new CartValidateResponse(true, [], priced, null);
    }

    private async Task<(List<CartLineResponse> Lines, List<RemovedCartItemDto> Removed, Dictionary<int, int> Stocks)> BuildLinesAsync(
        IReadOnlyList<CartLineRequest> items,
        bool removeOnMismatch,
        CancellationToken cancellationToken)
    {
        var ids = items.Select(i => i.VariantId).Distinct().ToList();
        var threshold = await GetLowStockThresholdAsync(cancellationToken);

        var variants = await _db.ArticleVariants
            .AsNoTracking()
            .Where(v => ids.Contains(v.Id))
            .Select(v => new
            {
                v.Id,
                v.ArticleId,
                v.Stock,
                v.IsActive,
                v.IsDeleted,
                ArticleName = v.Article.Name,
                ArticleNameEn = v.Article.NameEn,
                ArticleSlug = v.Article.Slug,
                v.Article.ImgPath,
                ArticleDeleted = v.Article.IsDeleted
            })
            .ToListAsync(cancellationToken);

        var byId = variants.ToDictionary(v => v.Id);
        var prices = await _pricing.GetVariantPricesAsync(ids, cancellationToken);
        var lines = new List<CartLineResponse>();
        var removed = new List<RemovedCartItemDto>();
        var stocks = new Dictionary<int, int>();

        foreach (var item in items)
        {
            if (!byId.TryGetValue(item.VariantId, out var v) || v.IsDeleted || v.ArticleDeleted || !v.IsActive)
            {
                if (removeOnMismatch)
                {
                    removed.Add(new RemovedCartItemDto(item.VariantId, byId.GetValueOrDefault(item.VariantId)?.ArticleName ?? "?", CartErrorCodes.Unavailable));
                }

                continue;
            }

            stocks[v.Id] = v.Stock;
            var name = string.IsNullOrWhiteSpace(v.ArticleNameEn) ? v.ArticleName : v.ArticleNameEn;

            if (v.Stock <= 0)
            {
                if (removeOnMismatch)
                {
                    removed.Add(new RemovedCartItemDto(item.VariantId, name, CartErrorCodes.OutOfStock));
                }

                continue;
            }

            if (item.Quantity > v.Stock)
            {
                if (removeOnMismatch)
                {
                    removed.Add(new RemovedCartItemDto(item.VariantId, name, CartErrorCodes.QuantityExceedsStock));
                }

                continue;
            }

            if (!prices.TryGetValue(item.VariantId, out var unit))
            {
                if (removeOnMismatch)
                {
                    removed.Add(new RemovedCartItemDto(item.VariantId, name, CartErrorCodes.Unavailable));
                }

                continue;
            }

            if (item.DisplayedFinalUnitPrice is decimal shown
                && Math.Abs(shown - unit.FinalPrice) > 0.009m)
            {
                if (removeOnMismatch)
                {
                    removed.Add(new RemovedCartItemDto(item.VariantId, name, CartErrorCodes.PriceChanged));
                }

                continue;
            }

            var stockState = StockStateCalculator.FromStock(v.Stock, threshold);
            var imgs = ImageUrlBuilder.FromBasePath(v.ImgPath);
            lines.Add(new CartLineResponse(
                item.VariantId,
                item.Quantity,
                name,
                v.ArticleSlug,
                imgs.Thumbnail ?? imgs.Card,
                unit,
                PriceCalculator.Round(unit.FinalPrice * item.Quantity),
                stockState.State,
                stockState.StockLeft));
        }

        return (lines, removed, stocks);
    }

    private async Task<CartPriceResponse> ToPriceResponseAsync(
        IReadOnlyList<CartLineResponse> lines,
        DeliveryMethod deliveryMethod,
        int? settlementId,
        CancellationToken cancellationToken)
    {
        var priced = await _pricing.PriceOrderAsync(
            lines.Select(l => (l.VariantId, l.Quantity)),
            deliveryMethod,
            settlementId,
            cancellationToken);

        var minRaw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.MinimumOrderAmount)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);
        var min = decimal.TryParse(minRaw, out var m) ? m : 0m;

        return new CartPriceResponse(
            lines,
            priced.Subtotal,
            priced.DiscountTotal,
            priced.DeliveryFee,
            priced.Total,
            priced.VatRatePercent,
            priced.VatAmount,
            min,
            priced.Subtotal >= min);
    }

    private async Task<int> GetLowStockThresholdAsync(CancellationToken cancellationToken)
    {
        var raw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.LowStockThreshold)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);
        return int.TryParse(raw, out var n) ? n : 5;
    }

    private static List<CartLineRequest> Merge(IEnumerable<CartLineRequest> items)
    {
        return items
            .Where(i => i.VariantId > 0 && i.Quantity > 0)
            .GroupBy(i => i.VariantId)
            .Select(g => new CartLineRequest
            {
                VariantId = g.Key,
                Quantity = g.Sum(x => x.Quantity),
                DisplayedFinalUnitPrice = g.LastOrDefault(x => x.DisplayedFinalUnitPrice is not null)?.DisplayedFinalUnitPrice
            })
            .ToList();
    }
}

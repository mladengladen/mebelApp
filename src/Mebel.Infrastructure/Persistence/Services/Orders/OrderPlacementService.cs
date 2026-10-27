using System.Globalization;
using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Cart;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.GuestSessions;
using Mebel.Application.Features.Orders;
using Mebel.Application.Features.Pricing;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Orders;

public sealed class OrderPlacementService : IOrderPlacementService
{
    private readonly AppDbContext _db;
    private readonly ICartService _cart;
    private readonly IPricingService _pricing;
    private readonly IGuestSessionService _guestSessions;
    private readonly IPaymentService _payments;
    private readonly IOrderEmailSender _emails;
    private readonly IBotCheck _botCheck;
    private readonly OrderAbuseOptions _abuse;
    private readonly AppOptions _app;
    private readonly BotCheckOptions _bot;
    private readonly TimeProvider _clock;

    public OrderPlacementService(
        AppDbContext db,
        ICartService cart,
        IPricingService pricing,
        IGuestSessionService guestSessions,
        IPaymentService payments,
        IOrderEmailSender emails,
        IBotCheck botCheck,
        IOptions<OrderAbuseOptions> abuse,
        IOptions<AppOptions> app,
        IOptions<BotCheckOptions> bot,
        TimeProvider clock)
    {
        _db = db;
        _cart = cart;
        _pricing = pricing;
        _guestSessions = guestSessions;
        _payments = payments;
        _emails = emails;
        _botCheck = botCheck;
        _abuse = abuse.Value;
        _app = app.Value;
        _bot = bot.Value;
        _clock = clock;
    }

    public async Task<PlaceOrderResult> PlaceAsync(
        PlaceOrderRequest request,
        Guid? idempotencyKey,
        int? userId,
        string? guestSessionRawToken,
        CancellationToken cancellationToken = default)
    {
        if (idempotencyKey is null || idempotencyKey == Guid.Empty)
        {
            throw new BusinessException(OrderErrorCodes.IdempotencyKeyRequired, "Idempotency-Key header is required.", 400);
        }

        if (!request.TermsAccepted)
        {
            throw new BusinessException(OrderErrorCodes.TermsNotAccepted, "You must accept the Terms of Sale.", 400);
        }

        if (request.DeliveryMethod == DeliveryMethod.Pickup
            && !await IsStorePickupAllowedAsync(cancellationToken))
        {
            throw new BusinessException(
                OrderErrorCodes.StorePickupDisabled,
                "Store pickup is not available.",
                400);
        }

        if (_bot.Enabled)
        {
            var ok = await _botCheck.VerifyAsync(request.BotToken ?? string.Empty, cancellationToken);
            if (!ok)
            {
                throw new BusinessException(OrderErrorCodes.BotCheckFailed, "Bot check failed.", 400);
            }
        }

        var existing = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.IdempotencyKey == idempotencyKey, cancellationToken);
        if (existing is not null)
        {
            var contactEmail = await ResolveContactEmailAsync(userId, request.GuestEmail, cancellationToken);
            var existingEmail = existing.UserId is not null
                ? await _db.Users.AsNoTracking().Where(u => u.Id == existing.UserId).Select(u => u.Email).FirstOrDefaultAsync(cancellationToken)
                : existing.GuestEmail;
            if (!string.Equals(existingEmail, contactEmail, StringComparison.OrdinalIgnoreCase)
                && existing.UserId != userId)
            {
                throw new BusinessException(OrderErrorCodes.IdempotencyKeyReused, "Idempotency key already used.", 409);
            }

            string? guestToken = null;
            DateTime? guestExp = null;
            if (existing.UserId is null)
            {
                var session = await _guestSessions.CreateOrExtendAsync(guestSessionRawToken, cancellationToken);
                guestToken = session.RawToken;
                guestExp = session.ExpiresAt;
            }

            return new PlaceOrderResult(true, MapSummary(existing), null, guestToken, guestExp, null, null);
        }

        var settlementId = request.DeliveryMethod == DeliveryMethod.Delivery ? request.SettlementId : null;
        var validation = await _cart.ValidateAsync(
            request.Items,
            request.DeliveryMethod,
            userId,
            settlementId,
            cancellationToken);
        if (!validation.Ok)
        {
            return new PlaceOrderResult(false, null, null, null, null, validation, validation.ErrorCode);
        }

        var phone = PhoneNormalizer.Normalize(request.Phone, request.PhoneCountryPrefix ?? "+389");
        if (!PhoneNormalizer.IsValidInternational(phone))
        {
            throw new BusinessException(OrderErrorCodes.InvalidPhone, "Phone number is invalid.", 400);
        }

        string email;
        string firstName = request.FirstName.Trim();
        string lastName = request.LastName.Trim();
        if (userId is int uid)
        {
            var user = await _db.Users.AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == uid && !u.IsDeleted, cancellationToken)
                ?? throw new BusinessException(OrderErrorCodes.GuestContactRequired, "User not found.", 400);
            if (user.IsOrderingBlocked)
            {
                throw new BusinessException(OrderErrorCodes.OrderingBlocked, "Ordering is blocked for this account.", 403);
            }

            email = user.Email;
            if (string.IsNullOrWhiteSpace(firstName)) firstName = user.FirstName;
            if (string.IsNullOrWhiteSpace(lastName)) lastName = user.LastName;
        }
        else
        {
            email = EmailNormalizer.Normalize(request.GuestEmail ?? string.Empty);
            if (string.IsNullOrEmpty(email) || !email.Contains('@'))
            {
                throw new BusinessException(OrderErrorCodes.InvalidEmail, "A valid email is required.", 400);
            }

            if (string.IsNullOrWhiteSpace(firstName) || string.IsNullOrWhiteSpace(lastName))
            {
                throw new BusinessException(OrderErrorCodes.GuestContactRequired, "Name is required.", 400);
            }
        }

        string? settlementName = null;
        if (request.DeliveryMethod == DeliveryMethod.Delivery)
        {
            if (request.SettlementId is not int sid)
            {
                throw new BusinessException(OrderErrorCodes.AddressRequired, "Settlement is required for delivery.", 400);
            }

            settlementName = await _db.Settlements.AsNoTracking()
                .Where(s => s.Id == sid && s.IsActive)
                .Select(s => s.Name)
                .FirstOrDefaultAsync(cancellationToken);
            if (settlementName is null)
            {
                throw new BusinessException(OrderErrorCodes.SettlementNotFound, "Settlement was not found.", 400);
            }
        }

        await EnsureOpenOrderLimitAsync(email, phone, cancellationToken);

        var language = string.IsNullOrWhiteSpace(request.PreferredLanguage) ? "en" : request.PreferredLanguage.Trim().ToLowerInvariant();
        if (language is not ("en" or "mk")) language = "en";

        var now = _clock.GetUtcNow().UtcDateTime;
        string? paymentUrl = null;
        string? guestRaw = null;
        DateTime? guestExpires = null;
        int? guestSessionId = null;

        if (userId is null)
        {
            var session = await _guestSessions.CreateOrExtendAsync(guestSessionRawToken, cancellationToken);
            guestSessionId = session.SessionId;
            guestRaw = session.RawToken;
            guestExpires = session.ExpiresAt;
        }

        Order order;
        try
        {
            var placed = await PlaceInTransactionAsync(
                request,
                idempotencyKey.Value,
                userId,
                guestSessionId,
                email,
                phone,
                firstName,
                lastName,
                settlementName,
                language,
                now,
                cancellationToken);
            if (placed.Validation is not null)
            {
                return new PlaceOrderResult(false, null, null, null, null, placed.Validation, placed.Validation.ErrorCode);
            }

            order = placed.Order!;
        }
        catch (DbUpdateException)
        {
            var replay = await IdempotentReplayAsync(idempotencyKey.Value, cancellationToken);
            if (replay is not null)
            {
                return new PlaceOrderResult(true, replay, null, guestRaw, guestExpires, null, null);
            }

            throw;
        }

        if (request.PaymentMethod == PaymentMethod.Card)
        {
            var pay = await _payments.CreatePaymentAsync(order.Id, cancellationToken);
            _db.ChangeTracker.Clear();
            var payment = new Payment
            {
                OrderId = order.Id,
                Provider = "Mock",
                ProviderRef = pay.ProviderRef,
                Amount = order.Total,
                Currency = order.Currency,
                Status = PaymentStatus.Pending,
                CreatedAt = now
            };
            _db.Payments.Add(payment);
            await _db.SaveChangesAsync(cancellationToken);
            paymentUrl = pay.RedirectUrl;
        }
        else
        {
            _emails.SendOrderConfirmation(MapSummary(order), email, language);
        }

        return new PlaceOrderResult(true, MapSummary(order), paymentUrl, guestRaw, guestExpires, null, null);
    }

    private async Task<(Order? Order, CartValidateResponse? Validation)> PlaceInTransactionAsync(
        PlaceOrderRequest request,
        Guid idempotencyKey,
        int? userId,
        int? guestSessionId,
        string email,
        string phone,
        string firstName,
        string lastName,
        string? settlementName,
        string language,
        DateTime now,
        CancellationToken cancellationToken)
    {
        await using var tx = await _db.Database.BeginTransactionAsync(cancellationToken);

        // Re-validate inside the transaction (race).
        var settlementId = request.DeliveryMethod == DeliveryMethod.Delivery ? request.SettlementId : null;
        var validation = await _cart.ValidateAsync(
            request.Items,
            request.DeliveryMethod,
            userId,
            settlementId,
            cancellationToken);
        if (!validation.Ok || validation.Cart is null)
        {
            await tx.RollbackAsync(cancellationToken);
            return (null, validation);
        }

        // Stock is not tracked: availability is just "variant and article are active" (checked by validation).
        var lines = validation.Cart.Lines;

        var priced = await _pricing.PriceOrderAsync(
            lines.Select(l => (l.VariantId, l.Quantity)),
            request.DeliveryMethod,
            request.DeliveryMethod == DeliveryMethod.Delivery ? request.SettlementId : null,
            cancellationToken);

        var orderNumber = await NextOrderNumberAsync(now, cancellationToken);
        var variantMeta = await LoadVariantSnapshotsAsync(lines.Select(l => l.VariantId).ToList(), cancellationToken);
        var order = new Order
        {
            OrderNumber = orderNumber,
            UserId = userId,
            GuestEmail = userId is null ? email : null,
            GuestPhone = userId is null ? phone : null,
            GuestSessionId = guestSessionId,
            TrackingToken = Guid.NewGuid(),
            Status = OrderStatus.InProcess,
            PaymentStatus = PaymentStatus.Pending,
            PaymentMethod = request.PaymentMethod,
            DeliveryMethod = request.DeliveryMethod,
            Subtotal = priced.Subtotal,
            DiscountTotal = priced.DiscountTotal,
            DeliveryFee = priced.DeliveryFee,
            Total = priced.Total,
            VatRatePercent = priced.VatRatePercent,
            VatAmount = priced.VatAmount,
            Currency = "MKD",
            ShipFirstName = firstName,
            ShipLastName = lastName,
            ShipPhone = phone,
            ShipAdditionalPhone = string.IsNullOrWhiteSpace(request.AdditionalPhone)
                ? null
                : PhoneNormalizer.Normalize(request.AdditionalPhone, request.PhoneCountryPrefix ?? "+389"),
            ShipSettlement = settlementName,
            ShipStreet = request.Street,
            ShipStreetNumber = request.StreetNumber,
            ShipBuildingNumber = request.BuildingNumber,
            ShipBlockEntrance = request.BlockEntrance,
            ShipApartment = request.Apartment,
            Note = request.Note,
            PreferredLanguage = language,
            IdempotencyKey = idempotencyKey,
            TermsAcceptedAt = now,
            CreatedAt = now
        };

        foreach (var line in lines)
        {
            var meta = variantMeta[line.VariantId];
            order.Items.Add(new OrderItem
            {
                VariantId = line.VariantId,
                ArticleName = meta.NameMk,
                ArticleNameEn = meta.NameEn,
                Sku = meta.Sku,
                Dimensions = meta.Dimensions,
                ColorMk = meta.ColorMk,
                ColorEn = meta.ColorEn,
                FabricMk = meta.FabricMk,
                FabricEn = meta.FabricEn,
                MaterialMk = meta.MaterialMk,
                MaterialEn = meta.MaterialEn,
                UnitPrice = line.UnitPrice.OriginalPrice,
                DiscountAmount = line.UnitPrice.DiscountAmount,
                FinalUnitPrice = line.UnitPrice.FinalPrice,
                Quantity = line.Quantity,
                LineTotal = line.LineTotal,
                PromotionId = line.UnitPrice.PromotionId
            });
        }

        order.History.Add(new OrderHistory
        {
            OldStatus = null,
            NewStatus = OrderStatus.InProcess,
            ChangedByUserId = userId,
            Note = "Order created",
            CreatedAt = now
        });

        _db.Orders.Add(order);
        await _db.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);
        return (order, null);
    }

    private async Task EnsureOpenOrderLimitAsync(string email, string phone, CancellationToken cancellationToken)
    {
        var open = await _db.Orders.AsNoTracking()
            .CountAsync(
                o => o.Status == OrderStatus.InProcess
                     && (o.GuestEmail == email
                         || o.ShipPhone == phone
                         || _db.Users.Any(u => u.Id == o.UserId && u.Email == email)),
                cancellationToken);
        if (open >= _abuse.MaxOpenInProcessOrders)
        {
            throw new BusinessException(OrderErrorCodes.TooManyOpenOrders, "Too many open orders.", 429);
        }
    }

    private async Task<bool> IsStorePickupAllowedAsync(CancellationToken cancellationToken)
    {
        var raw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.AllowStorePickup)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(raw))
        {
            return true;
        }

        return raw.Trim() switch
        {
            "1" => true,
            "0" => false,
            _ => bool.TryParse(raw, out var b) ? b : true,
        };
    }

    private async Task<string> NextOrderNumberAsync(DateTime utcNow, CancellationToken cancellationToken)
    {
        var tz = StoreTimeZone.Resolve(_app.StoreTimeZone);
        var localDateTime = TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utcNow, DateTimeKind.Utc), tz);
        var localDate = DateOnly.FromDateTime(localDateTime);

        var counter = await _db.OrderNumberCounters
            .FirstOrDefaultAsync(c => c.Date == localDate, cancellationToken);
        if (counter is null)
        {
            counter = new OrderNumberCounter { Date = localDate, LastNumber = 1 };
            _db.OrderNumberCounters.Add(counter);
        }
        else
        {
            counter.LastNumber += 1;
            _db.OrderNumberCounters.Update(counter);
        }

        await _db.SaveChangesAsync(cancellationToken);
        return $"{localDate:yyyy-MM-dd}-{counter.LastNumber}";
    }

    private async Task<Dictionary<int, VariantSnap>> LoadVariantSnapshotsAsync(
        IReadOnlyList<int> variantIds,
        CancellationToken cancellationToken)
    {
        var rows = await _db.ArticleVariants.AsNoTracking()
            .Where(v => variantIds.Contains(v.Id))
            .Select(v => new VariantRow(
                v.Id,
                v.Sku,
                v.Article.Name,
                v.Article.NameEn,
                v.CustomWidth ?? v.Article.Width,
                v.CustomHeight ?? v.Article.Height,
                v.CustomDepth ?? v.Article.Depth,
                v.Color != null ? v.Color.NameMk : null,
                v.Color != null ? v.Color.NameEn : null,
                v.Fabric != null ? v.Fabric.NameMk : null,
                v.Fabric != null ? v.Fabric.NameEn : null,
                v.FabricMaterial != null ? v.FabricMaterial.NameMk : null,
                v.FabricMaterial != null ? v.FabricMaterial.NameEn : null))
            .ToListAsync(cancellationToken);
        return rows.ToDictionary(
            r => r.Id,
            r => new VariantSnap(
                r.Id, r.Sku, r.NameMk, r.NameEn,
                DimensionFormatter.Format(r.Width, r.Height, r.Depth),
                r.ColorMk, r.ColorEn,
                r.FabricMk, r.FabricEn,
                r.MaterialMk, r.MaterialEn));
    }

    private async Task<string> ResolveContactEmailAsync(int? userId, string? guestEmail, CancellationToken cancellationToken)
    {
        if (userId is int uid)
        {
            return await _db.Users.AsNoTracking().Where(u => u.Id == uid).Select(u => u.Email).FirstAsync(cancellationToken);
        }

        return EmailNormalizer.Normalize(guestEmail ?? string.Empty);
    }

    private async Task<OrderSummaryDto?> IdempotentReplayAsync(Guid key, CancellationToken cancellationToken)
    {
        var order = await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.IdempotencyKey == key, cancellationToken);
        return order is null ? null : MapSummary(order);
    }

    private static OrderSummaryDto MapSummary(Order order) => new(
        order.Id,
        order.OrderNumber,
        order.TrackingToken,
        order.Status,
        order.PaymentStatus,
        order.PaymentMethod,
        order.DeliveryMethod,
        order.Subtotal,
        order.DiscountTotal,
        order.DeliveryFee,
        order.Total,
        order.VatRatePercent,
        order.VatAmount,
        order.Currency,
        order.Items.Select(i => new OrderItemSummaryDto(
            i.VariantId,
            string.IsNullOrWhiteSpace(i.ArticleNameEn) ? i.ArticleName : i.ArticleNameEn!,
            i.Sku,
            i.Quantity,
            i.FinalUnitPrice,
            i.LineTotal,
            i.Dimensions,
            string.IsNullOrWhiteSpace(i.ColorEn) ? i.ColorMk : i.ColorEn,
            string.IsNullOrWhiteSpace(i.FabricEn) ? i.FabricMk : i.FabricEn,
            string.IsNullOrWhiteSpace(i.MaterialEn) ? i.MaterialMk : i.MaterialEn)).ToList());

    private sealed record VariantSnap(
        int Id,
        string Sku,
        string NameMk,
        string? NameEn,
        string? Dimensions,
        string? ColorMk,
        string? ColorEn,
        string? FabricMk,
        string? FabricEn,
        string? MaterialMk,
        string? MaterialEn);

    private sealed record VariantRow(
        int Id,
        string Sku,
        string NameMk,
        string? NameEn,
        decimal? Width,
        decimal? Height,
        decimal? Depth,
        string? ColorMk,
        string? ColorEn,
        string? FabricMk,
        string? FabricEn,
        string? MaterialMk,
        string? MaterialEn);
}

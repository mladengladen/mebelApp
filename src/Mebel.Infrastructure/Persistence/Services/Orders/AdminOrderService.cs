using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Catalog;
using Mebel.Application.Features.Orders;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Orders;

public sealed class AdminOrderService : IAdminOrderService
{
    private readonly AppDbContext _db;
    private readonly IOrderStatusService _status;
    private readonly PagingOptions _paging;
    private readonly AppOptions _app;

    public AdminOrderService(
        AppDbContext db,
        IOrderStatusService status,
        IOptions<PagingOptions> paging,
        IOptions<AppOptions> app)
    {
        _db = db;
        _status = status;
        _paging = paging.Value;
        _app = app.Value;
    }

    public async Task<AdminOrderListResponse> ListAsync(
        AdminOrderListQuery query,
        CancellationToken cancellationToken = default)
    {
        var page = query.Page < 1 ? 1 : query.Page;
        var pageSize = query.PageSize < 1
            ? _paging.DefaultPageSize
            : Math.Min(query.PageSize, _paging.MaxPageSize);

        var q = _db.Orders.AsNoTracking().AsQueryable();

        if (query.PaymentStatus is PaymentStatus paymentStatus)
        {
            q = q.Where(o => o.PaymentStatus == paymentStatus);
        }

        if (query.DeliveryMethod is DeliveryMethod deliveryMethod)
        {
            q = q.Where(o => o.DeliveryMethod == deliveryMethod);
        }

        var storeTz = StoreTimeZone.Resolve(_app.StoreTimeZone);

        if (query.FromDate is DateOnly from)
        {
            var fromUtc = StoreTimeZone.StartOfLocalDayUtc(from, storeTz);
            q = q.Where(o => o.CreatedAt >= fromUtc);
        }

        if (query.ToDate is DateOnly to)
        {
            var toUtcExclusive = StoreTimeZone.StartOfLocalDayUtc(to.AddDays(1), storeTz);
            q = q.Where(o => o.CreatedAt < toUtcExclusive);
        }

        if (!string.IsNullOrWhiteSpace(query.Customer))
        {
            var term = query.Customer.Trim();
            q = q.Where(o =>
                o.OrderNumber.Contains(term)
                || (o.GuestEmail != null && o.GuestEmail.Contains(term))
                || (o.ShipFirstName != null && o.ShipFirstName.Contains(term))
                || (o.ShipLastName != null && o.ShipLastName.Contains(term))
                || (o.ShipPhone != null && o.ShipPhone.Contains(term))
                || (o.User != null && o.User.Email.Contains(term))
                || (o.User != null && o.User.FirstName.Contains(term))
                || (o.User != null && o.User.LastName.Contains(term)));
        }

        // Status chip counts respect all filters except status (mirror articles chips).
        var allCount = await q.CountAsync(cancellationToken);
        var inProcessCount = await q.CountAsync(o => o.Status == OrderStatus.InProcess, cancellationToken);
        var processedCount = await q.CountAsync(o => o.Status == OrderStatus.Processed, cancellationToken);
        var completedCount = await q.CountAsync(o => o.Status == OrderStatus.Completed, cancellationToken);
        var canceledCount = await q.CountAsync(o => o.Status == OrderStatus.Canceled, cancellationToken);

        if (query.Status is OrderStatus status)
        {
            q = q.Where(o => o.Status == status);
        }

        var total = await q.CountAsync(cancellationToken);
        var orders = await q
            .Include(o => o.Items)
            .Include(o => o.User)
            .OrderByDescending(o => o.CreatedAt)
            .ThenByDescending(o => o.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var items = orders.Select(o =>
        {
            var email = o.GuestEmail ?? o.User?.Email;
            var name = $"{o.ShipFirstName} {o.ShipLastName}".Trim();
            if (string.IsNullOrWhiteSpace(name) && o.User is not null)
            {
                name = $"{o.User.FirstName} {o.User.LastName}".Trim();
            }

            var label = string.IsNullOrWhiteSpace(name) ? email : $"{name} ({email})";
            return new AdminOrderListItemDto(
                o.Id,
                o.OrderNumber,
                o.Status,
                o.PaymentStatus,
                o.PaymentMethod,
                o.DeliveryMethod,
                o.Total,
                o.Currency,
                o.CreatedAt,
                label,
                email,
                o.Items.Sum(i => i.Quantity));
        }).ToList();

        return new AdminOrderListResponse(
            items,
            page,
            pageSize,
            total,
            allCount,
            inProcessCount,
            processedCount,
            completedCount,
            canceledCount);
    }

    public async Task<AdminOrderDetailDto?> GetAsync(int orderId, CancellationToken cancellationToken = default)
    {
        var order = await LoadDetailAsync(orderId, cancellationToken);
        return order is null ? null : await MapDetailAsync(order, cancellationToken);
    }

    public async Task<AdminOrderDetailDto> ChangeStatusAsync(
        int orderId,
        int adminUserId,
        OrderStatus newStatus,
        string? note,
        CancellationToken cancellationToken = default)
    {
        await _status.ChangeStatusByAdminAsync(orderId, adminUserId, newStatus, note, cancellationToken);
        var order = await LoadDetailAsync(orderId, cancellationToken)
            ?? throw new BusinessException(OrderErrorCodes.OrderNotFound, "Order was not found.", 404);
        return await MapDetailAsync(order, cancellationToken);
    }

    private async Task<Order?> LoadDetailAsync(int orderId, CancellationToken cancellationToken)
        => await _db.Orders.AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.History)
            .Include(o => o.User)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);

    private async Task<AdminOrderDetailDto> MapDetailAsync(Order order, CancellationToken cancellationToken)
    {
        var email = order.GuestEmail ?? order.User?.Email;
        var name = $"{order.ShipFirstName} {order.ShipLastName}".Trim();
        if (string.IsNullOrWhiteSpace(name) && order.User is not null)
        {
            name = $"{order.User.FirstName} {order.User.LastName}".Trim();
        }

        var label = string.IsNullOrWhiteSpace(name) ? email : name;
        var history = order.History
            .OrderBy(h => h.CreatedAt)
            .ThenBy(h => h.Id)
            .Select(h => new OrderHistoryEntryDto(h.Id, h.OldStatus, h.NewStatus, h.Note, h.CreatedAt))
            .ToList();

        var variantIds = order.Items.Select(i => i.VariantId).Distinct().ToList();
        var variantMeta = await _db.ArticleVariants.AsNoTracking()
            .Where(v => variantIds.Contains(v.Id))
            .Select(v => new
            {
                v.Id,
                VariantImgPath = v.Image != null ? v.Image.ImgPath : null,
                ArticleImgPath = v.Article.ImgPath,
                ColorHex = v.Color != null ? v.Color.HexCode : null,
            })
            .ToListAsync(cancellationToken);
        var byVariant = variantMeta.ToDictionary(v => v.Id);

        var items = order.Items.Select(i =>
        {
            var baseItem = OrderMapping.ToItem(i);
            byVariant.TryGetValue(i.VariantId, out var meta);
            var imgPath = meta?.VariantImgPath ?? meta?.ArticleImgPath;
            var thumb = ImageUrlBuilder.FromBasePath(imgPath).Thumbnail;
            return baseItem with { ImageUrl = thumb, ColorHex = meta?.ColorHex };
        }).ToList();

        return new AdminOrderDetailDto(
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
            order.CreatedAt,
            email,
            order.ShipPhone ?? order.GuestPhone,
            label,
            order.UserId,
            order.ShipFirstName,
            order.ShipLastName,
            order.ShipSettlement,
            order.ShipStreet,
            order.ShipStreetNumber,
            order.ShipBuildingNumber,
            order.ShipBlockEntrance,
            order.ShipApartment,
            items,
            history,
            AdminOrderStatusRules.GetAllowedNextStatuses(order));
    }
}

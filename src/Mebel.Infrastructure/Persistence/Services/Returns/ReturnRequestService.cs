using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Returns;
using Mebel.Domain.Entities;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Returns;

public sealed class ReturnRequestService : IReturnRequestService
{
    private readonly AppDbContext _db;
    private readonly IFileStorage _storage;
    private readonly ImageOptions _images;
    private readonly TimeProvider _clock;

    public ReturnRequestService(
        AppDbContext db,
        IFileStorage storage,
        IOptions<ImageOptions> images,
        TimeProvider clock)
    {
        _db = db;
        _storage = storage;
        _images = images.Value;
        _clock = clock;
    }

    public async Task<IReadOnlyList<EligibleReturnItemDto>> ListEligibleItemsAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        var windowDays = await GetReturnWindowDaysAsync(cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;

        var orders = await _db.Orders.AsNoTracking()
            .Where(o => o.UserId == userId && o.Status == OrderStatus.Completed)
            .Select(o => new
            {
                o.Id,
                o.OrderNumber,
                Items = o.Items.Select(i => new
                {
                    i.Id,
                    i.ArticleName,
                    i.ArticleNameEn,
                    i.Sku,
                    i.Dimensions,
                    i.ColorMk,
                    i.ColorEn,
                    i.FabricMk,
                    i.FabricEn,
                    i.MaterialMk,
                    i.MaterialEn,
                    i.Quantity,
                }).ToList(),
                CompletedAt = o.History
                    .Where(h => h.NewStatus == OrderStatus.Completed)
                    .Max(h => (DateTime?)h.CreatedAt),
            })
            .ToListAsync(cancellationToken);

        var itemIds = orders.SelectMany(o => o.Items.Select(i => i.Id)).ToList();
        var requestedByItem = await _db.ReturnRequests.AsNoTracking()
            .Where(r => itemIds.Contains(r.OrderItemId) && r.Status != ReturnRequestStatus.Rejected)
            .GroupBy(r => r.OrderItemId)
            .Select(g => new { OrderItemId = g.Key, Qty = g.Sum(x => x.Quantity) })
            .ToDictionaryAsync(x => x.OrderItemId, x => x.Qty, cancellationToken);

        var result = new List<EligibleReturnItemDto>();
        foreach (var order in orders)
        {
            if (order.CompletedAt is null
                || !ReturnEligibility.IsWithinWindow(order.CompletedAt.Value, windowDays, now))
            {
                continue;
            }

            foreach (var item in order.Items)
            {
                var requested = requestedByItem.GetValueOrDefault(item.Id);
                var available = ReturnEligibility.AvailableQuantity(item.Quantity, requested);
                if (available <= 0)
                {
                    continue;
                }

                result.Add(new EligibleReturnItemDto(
                    item.Id,
                    order.Id,
                    order.OrderNumber,
                    order.CompletedAt.Value,
                    item.ArticleName,
                    item.ArticleNameEn,
                    item.Sku,
                    item.Dimensions,
                    item.ColorMk,
                    item.ColorEn,
                    item.FabricMk,
                    item.FabricEn,
                    item.MaterialMk,
                    item.MaterialEn,
                    item.Quantity,
                    requested,
                    available));
            }
        }

        return result;
    }

    public async Task<IReadOnlyList<CustomerReturnRequestDto>> ListMineAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        var rows = await _db.ReturnRequests.AsNoTracking()
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                r.Id,
                r.OrderId,
                OrderNumber = r.Order.OrderNumber,
                r.OrderItemId,
                ArticleName = r.OrderItem.ArticleName,
                r.Quantity,
                r.Reason,
                r.ImgPath,
                r.Status,
                r.AdminNote,
                r.CreatedAt,
                r.ResolvedAt,
            })
            .ToListAsync(cancellationToken);

        return rows.Select(r => new CustomerReturnRequestDto(
            r.Id,
            r.OrderId,
            r.OrderNumber,
            r.OrderItemId,
            r.ArticleName,
            r.Quantity,
            r.Reason,
            ImgUrl(r.ImgPath),
            r.Status,
            r.AdminNote,
            r.CreatedAt,
            r.ResolvedAt)).ToList();
    }

    public async Task<CustomerReturnRequestDto> CreateAsync(
        int userId,
        CreateReturnRequestBody request,
        Stream? image,
        string? imageFileName,
        CancellationToken cancellationToken = default)
    {
        var windowDays = await GetReturnWindowDaysAsync(cancellationToken);
        var now = _clock.GetUtcNow().UtcDateTime;

        var item = await _db.OrderItems.AsNoTracking()
            .Where(i => i.Id == request.OrderItemId)
            .Select(i => new
            {
                i.Id,
                i.OrderId,
                i.ArticleName,
                i.Sku,
                i.Quantity,
                OrderUserId = i.Order.UserId,
                OrderStatus = i.Order.Status,
                OrderNumber = i.Order.OrderNumber,
                CompletedAt = i.Order.History
                    .Where(h => h.NewStatus == OrderStatus.Completed)
                    .Max(h => (DateTime?)h.CreatedAt),
            })
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new BusinessException(ReturnErrorCodes.NotFound, "Order item was not found.", 404);

        if (item.OrderUserId != userId)
        {
            throw new BusinessException(ReturnErrorCodes.NotEligible, "This item is not eligible for return.", 400);
        }

        if (item.OrderStatus != OrderStatus.Completed)
        {
            throw new BusinessException(ReturnErrorCodes.NotEligible, "Only completed orders can be returned.", 400);
        }

        if (item.CompletedAt is null
            || !ReturnEligibility.IsWithinWindow(item.CompletedAt.Value, windowDays, now))
        {
            throw new BusinessException(ReturnErrorCodes.NotEligible, "The return window has passed.", 400);
        }

        if (request.Quantity < 1)
        {
            throw new BusinessException(
                ReturnErrorCodes.InvalidQuantity,
                "Quantity must be at least 1.",
                400);
        }

        var already = await _db.ReturnRequests.AsNoTracking()
            .Where(r => r.OrderItemId == item.Id && r.Status != ReturnRequestStatus.Rejected)
            .SumAsync(r => (int?)r.Quantity, cancellationToken) ?? 0;
        var available = ReturnEligibility.AvailableQuantity(item.Quantity, already);
        if (request.Quantity > available || request.Quantity > item.Quantity)
        {
            throw new BusinessException(
                ReturnErrorCodes.InvalidQuantity,
                "Requested quantity exceeds what can still be returned for this line.",
                400);
        }

        string? imgPath = null;
        if (image is not null && !string.IsNullOrWhiteSpace(imageFileName))
        {
            imgPath = await SaveReturnImageAsync(image, imageFileName, cancellationToken);
        }

        var entity = new ReturnRequest
        {
            OrderId = item.OrderId,
            OrderItemId = item.Id,
            UserId = userId,
            Quantity = request.Quantity,
            Reason = request.Reason.Trim(),
            ImgPath = imgPath,
            Status = ReturnRequestStatus.Pending,
            CreatedAt = now,
        };
        _db.ReturnRequests.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);

        return new CustomerReturnRequestDto(
            entity.Id,
            entity.OrderId,
            item.OrderNumber,
            entity.OrderItemId,
            item.ArticleName,
            entity.Quantity,
            entity.Reason,
            ImgUrl(entity.ImgPath),
            entity.Status,
            entity.AdminNote,
            entity.CreatedAt,
            entity.ResolvedAt);
    }

    private async Task<string> SaveReturnImageAsync(Stream image, string fileName, CancellationToken cancellationToken)
    {
        if (image.CanSeek && image.Length > _images.MaxUploadBytes)
        {
            throw new BusinessException(ReturnErrorCodes.ImageTooLarge, "Image exceeds the maximum upload size.", 400);
        }

        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        if (ext is not (".jpg" or ".jpeg" or ".png" or ".webp"))
        {
            throw new BusinessException(ReturnErrorCodes.InvalidImage, "Unsupported image type.", 400);
        }

        await using var ms = new MemoryStream();
        await image.CopyToAsync(ms, cancellationToken);
        if (ms.Length > _images.MaxUploadBytes)
        {
            throw new BusinessException(ReturnErrorCodes.ImageTooLarge, "Image exceeds the maximum upload size.", 400);
        }

        ms.Position = 0;
        var relative = $"returns/{Guid.NewGuid():N}{ext}";
        await _storage.SaveAsync(ms, relative, cancellationToken);
        return relative;
    }

    private async Task<int> GetReturnWindowDaysAsync(CancellationToken cancellationToken)
    {
        var raw = await _db.Settings.AsNoTracking()
            .Where(s => s.Key == SettingKeys.ReturnWindowDays)
            .Select(s => s.Value)
            .FirstOrDefaultAsync(cancellationToken);
        return int.TryParse(raw, out var days) ? days : 14;
    }

    private static string? ImgUrl(string? path)
        => string.IsNullOrWhiteSpace(path) ? null : $"/media/{path.TrimStart('/')}";
}

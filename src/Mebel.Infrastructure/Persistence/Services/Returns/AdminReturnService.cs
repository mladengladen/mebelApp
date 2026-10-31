using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Helpers;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Returns;
using Mebel.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Returns;

public sealed class AdminReturnService : IAdminReturnService
{
    private readonly AppDbContext _db;
    private readonly IReturnEmailSender _emails;
    private readonly PagingOptions _paging;
    private readonly AppOptions _app;
    private readonly TimeProvider _clock;

    public AdminReturnService(
        AppDbContext db,
        IReturnEmailSender emails,
        IOptions<PagingOptions> paging,
        IOptions<AppOptions> app,
        TimeProvider clock)
    {
        _db = db;
        _emails = emails;
        _paging = paging.Value;
        _app = app.Value;
        _clock = clock;
    }

    public async Task<AdminReturnListResponse> ListAsync(
        AdminReturnListQuery query,
        CancellationToken cancellationToken = default)
    {
        var page = query.Page < 1 ? 1 : query.Page;
        var pageSize = query.PageSize < 1
            ? _paging.DefaultPageSize
            : Math.Min(query.PageSize, _paging.MaxPageSize);

        var q = _db.ReturnRequests.AsNoTracking().AsQueryable();

        var tz = StoreTimeZone.Resolve(_app.StoreTimeZone);
        if (query.FromDate is DateOnly from)
        {
            var fromUtc = StoreTimeZone.StartOfLocalDayUtc(from, tz);
            q = q.Where(r => r.CreatedAt >= fromUtc);
        }

        if (query.ToDate is DateOnly to)
        {
            var toUtcExclusive = StoreTimeZone.StartOfLocalDayUtc(to.AddDays(1), tz);
            q = q.Where(r => r.CreatedAt < toUtcExclusive);
        }

        if (!string.IsNullOrWhiteSpace(query.Customer))
        {
            var term = query.Customer.Trim();
            q = q.Where(r =>
                r.User.Email.Contains(term)
                || r.User.FirstName.Contains(term)
                || r.User.LastName.Contains(term)
                || r.Order.OrderNumber.Contains(term));
        }

        var allCount = await q.CountAsync(cancellationToken);
        var pendingCount = await q.CountAsync(r => r.Status == ReturnRequestStatus.Pending, cancellationToken);
        var approvedCount = await q.CountAsync(r => r.Status == ReturnRequestStatus.Approved, cancellationToken);
        var rejectedCount = await q.CountAsync(r => r.Status == ReturnRequestStatus.Rejected, cancellationToken);
        var completedCount = await q.CountAsync(r => r.Status == ReturnRequestStatus.Completed, cancellationToken);

        if (query.Status is ReturnRequestStatus status)
        {
            q = q.Where(r => r.Status == status);
        }

        var total = await q.CountAsync(cancellationToken);
        var items = await q
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new AdminReturnListItemDto(
                r.Id,
                r.Order.OrderNumber,
                r.User.Email,
                r.OrderItem.ArticleName,
                r.Quantity,
                r.Status,
                r.CreatedAt))
            .ToListAsync(cancellationToken);

        return new AdminReturnListResponse(
            items,
            total,
            page,
            pageSize,
            allCount,
            pendingCount,
            approvedCount,
            rejectedCount,
            completedCount);
    }

    public async Task<AdminReturnDetailDto> GetAsync(int id, CancellationToken cancellationToken = default)
    {
        var r = await _db.ReturnRequests.AsNoTracking()
            .Where(x => x.Id == id)
            .Select(x => new
            {
                x.Id,
                x.OrderId,
                OrderNumber = x.Order.OrderNumber,
                x.OrderItemId,
                ArticleName = x.OrderItem.ArticleName,
                Sku = x.OrderItem.Sku,
                x.Quantity,
                x.Reason,
                x.ImgPath,
                x.Status,
                x.AdminNote,
                x.CreatedAt,
                x.ResolvedAt,
                x.UserId,
                CustomerEmail = x.User.Email,
                CustomerName = x.User.FirstName + " " + x.User.LastName,
            })
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new BusinessException(ReturnErrorCodes.NotFound, "Return request was not found.", 404);

        return new AdminReturnDetailDto(
            r.Id,
            r.OrderId,
            r.OrderNumber,
            r.OrderItemId,
            r.ArticleName,
            r.Sku,
            r.Quantity,
            r.Reason,
            string.IsNullOrWhiteSpace(r.ImgPath) ? null : $"/media/{r.ImgPath.TrimStart('/')}",
            r.Status,
            r.AdminNote,
            r.CreatedAt,
            r.ResolvedAt,
            r.UserId,
            r.CustomerEmail,
            r.CustomerName.Trim());
    }

    public async Task<AdminReturnDetailDto> UpdateStatusAsync(
        int id,
        int adminUserId,
        AdminUpdateReturnStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!Enum.IsDefined(request.Status))
        {
            throw new BusinessException(ReturnErrorCodes.InvalidStatus, "Invalid return status.", 400);
        }

        var entity = await _db.ReturnRequests.AsTracking()
            .Include(r => r.OrderItem)
            .Include(r => r.Order)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == id, cancellationToken)
            ?? throw new BusinessException(ReturnErrorCodes.NotFound, "Return request was not found.", 404);

        var previous = entity.Status;
        entity.Status = request.Status;
        entity.AdminNote = string.IsNullOrWhiteSpace(request.AdminNote) ? entity.AdminNote : request.AdminNote.Trim();
        if (request.Status is ReturnRequestStatus.Approved or ReturnRequestStatus.Rejected or ReturnRequestStatus.Completed)
        {
            entity.ResolvedAt = _clock.GetUtcNow().UtcDateTime;
            entity.ResolvedByUserId = adminUserId;
        }

        await _db.SaveChangesAsync(cancellationToken);

        if (previous != request.Status)
        {
            var dto = await GetAsync(id, cancellationToken);
            var customerDto = new CustomerReturnRequestDto(
                dto.Id,
                dto.OrderId,
                dto.OrderNumber,
                dto.OrderItemId,
                dto.ArticleName,
                dto.Quantity,
                dto.Reason,
                dto.ImgUrl,
                dto.Status,
                dto.AdminNote,
                dto.CreatedAt,
                dto.ResolvedAt);
            _emails.SendStatusChanged(customerDto, entity.User.Email, entity.User.PreferredLanguage);
        }

        return await GetAsync(id, cancellationToken);
    }
}

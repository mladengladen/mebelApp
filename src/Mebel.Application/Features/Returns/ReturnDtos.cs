using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Returns;

public sealed record EligibleReturnItemDto(
    int OrderItemId,
    int OrderId,
    string OrderNumber,
    DateTime OrderCompletedAt,
    string ArticleName,
    string? ArticleNameEn,
    string? Sku,
    string? Dimensions,
    string? ColorMk,
    string? ColorEn,
    string? FabricMk,
    string? FabricEn,
    string? MaterialMk,
    string? MaterialEn,
    int OrderedQuantity,
    int AlreadyRequestedQuantity,
    int AvailableQuantity);

public sealed record CustomerReturnRequestDto(
    int Id,
    int OrderId,
    string OrderNumber,
    int OrderItemId,
    string ArticleName,
    int Quantity,
    string Reason,
    string? ImgUrl,
    ReturnRequestStatus Status,
    string? AdminNote,
    DateTime CreatedAt,
    DateTime? ResolvedAt);

public sealed class CreateReturnRequestBody
{
    public int OrderItemId { get; set; }
    public int Quantity { get; set; }
    public string Reason { get; set; } = string.Empty;
}

public sealed class AdminReturnListQuery
{
    public ReturnRequestStatus? Status { get; set; }
    public DateOnly? FromDate { get; set; }
    public DateOnly? ToDate { get; set; }
    public string? Customer { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 24;
}

public sealed record AdminReturnListItemDto(
    int Id,
    string OrderNumber,
    string CustomerEmail,
    string ArticleName,
    int Quantity,
    ReturnRequestStatus Status,
    DateTime CreatedAt);

public sealed record AdminReturnListResponse(
    IReadOnlyList<AdminReturnListItemDto> Items,
    int TotalCount,
    int Page,
    int PageSize,
    /// <summary>Chip counts: same filters except status.</summary>
    int AllCount,
    int PendingCount,
    int ApprovedCount,
    int RejectedCount,
    int CompletedCount);

public sealed record AdminReturnDetailDto(
    int Id,
    int OrderId,
    string OrderNumber,
    int OrderItemId,
    string ArticleName,
    string? Sku,
    int Quantity,
    string Reason,
    string? ImgUrl,
    ReturnRequestStatus Status,
    string? AdminNote,
    DateTime CreatedAt,
    DateTime? ResolvedAt,
    int UserId,
    string CustomerEmail,
    string? CustomerName);

public sealed class AdminUpdateReturnStatusRequest
{
    public ReturnRequestStatus Status { get; set; }
    public string? AdminNote { get; set; }
}

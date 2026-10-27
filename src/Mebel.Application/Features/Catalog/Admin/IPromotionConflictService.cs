using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Catalog.Admin;

public sealed class PromotionConflictQuery
{
    public int? ExcludePromotionId { get; init; }
    public PromotionStatus Status { get; init; }
    public bool IsLimited { get; init; }
    public DateTime? StartDateUtc { get; init; }
    public DateTime? EndDateUtc { get; init; }
    public IReadOnlyList<int> ArticleIds { get; init; } = [];
}

public interface IPromotionConflictService
{
    Task<IReadOnlyList<AdminPromotionConflictDto>> FindConflictsAsync(
        PromotionConflictQuery query,
        CancellationToken cancellationToken = default);
}

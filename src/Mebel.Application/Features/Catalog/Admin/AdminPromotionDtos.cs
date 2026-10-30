using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Catalog.Admin;

public sealed record AdminPromotionListItemDto(
    int Id,
    string Name,
    string? NameEn,
    DiscountType DiscountType,
    decimal Value,
    PromotionStatus Status,
    bool IsLimited,
    DateTime? StartDate,
    DateTime? EndDate,
    bool ShowAsBanner,
    int ArticleCount);

public sealed record AdminPromotionConflictDto(
    int ArticleId,
    string ArticleName,
    int ExistingPromotionId,
    string ExistingPromotionName);

public sealed record AdminPromotionArticleDto(
    int ArticleId,
    DiscountType DiscountType,
    decimal Value);

public sealed record AdminPromotionDetailDto(
    int Id,
    string Name,
    string? NameEn,
    bool ShowAsBanner,
    string? ImgPath,
    string? BannerUrl,
    DiscountType DiscountType,
    decimal Value,
    PromotionStatus Status,
    bool IsLimited,
    DateTime? StartDate,
    DateTime? EndDate,
    IReadOnlyList<AdminPromotionArticleDto> Articles,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed class UpsertAdminPromotionArticleRequest
{
    public int ArticleId { get; set; }
    public DiscountType DiscountType { get; set; }
    public decimal Value { get; set; }
}

public sealed class UpsertAdminPromotionRequest
{
    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public bool ShowAsBanner { get; set; }
    public PromotionStatus Status { get; set; } = PromotionStatus.Draft;
    public bool IsLimited { get; set; }
    /// <summary>Interpreted as store-local wall time when Kind is Unspecified; stored as UTC.</summary>
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public List<UpsertAdminPromotionArticleRequest> Articles { get; set; } = [];
    /// <summary>Id from POST /api/admin/promotions/banner/stage; applies a 3:1 banner uploaded before the promotion exists.</summary>
    public Guid? BannerStagingId { get; set; }
    /// <summary>When conflicts exist, pass "DeleteExisting" to soft-delete conflicting promotions and save.</summary>
    public string? ResolveConflicts { get; set; }
}

public sealed record StagedBannerDto(Guid StagingId, string Url);

public static class PromotionResolveConflicts
{
    public const string DeleteExisting = "DeleteExisting";
}

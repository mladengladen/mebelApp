namespace Mebel.Application.Features.Catalog.Admin;

public sealed class AdminArticleListQuery
{
    public string? Search { get; set; }
    public int? CategoryId { get; set; }
    public bool? IsActive { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 24;
}

public sealed record AdminArticleListItemDto(
    int Id,
    string Name,
    string? NameEn,
    string Slug,
    int CategoryId,
    string CategoryName,
    bool IsActive,
    int VariantCount,
    string? ThumbUrl,
    DateTime CreatedAt);

public sealed record AdminArticleListResponse(
    IReadOnlyList<AdminArticleListItemDto> Items,
    int TotalCount,
    int Page,
    int PageSize);

public sealed record AdminArticleAttributeDto(string Key, string Value);

public sealed record AdminVariantDto(
    int? Id,
    string Sku,
    int? SizeId,
    int? ColorId,
    int? AngleId,
    decimal Price,
    int Stock,
    bool IsActive,
    bool IsDeleted,
    string? RowVersionBase64);

public sealed record AdminArticleDetailDto(
    int Id,
    int CategoryId,
    string Name,
    string? NameEn,
    string Slug,
    string? Description,
    string? DescriptionEn,
    bool IsActive,
    string? ImgPath,
    string? ThumbUrl,
    string? CardUrl,
    string? FullUrl,
    IReadOnlyList<AdminArticleAttributeDto> Attributes,
    IReadOnlyList<AdminVariantDto> Variants,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public sealed class UpsertAdminVariantRequest
{
    public int? Id { get; set; }
    public string Sku { get; set; } = string.Empty;
    public int? SizeId { get; set; }
    public int? ColorId { get; set; }
    public int? AngleId { get; set; }
    public decimal Price { get; set; }
    public int Stock { get; set; }
    public bool IsActive { get; set; } = true;
    public bool Delete { get; set; }
    public string? RowVersionBase64 { get; set; }
}

public sealed class UpsertAdminArticleRequest
{
    public int CategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public string? Slug { get; set; }
    public string? Description { get; set; }
    public string? DescriptionEn { get; set; }
    public bool IsActive { get; set; } = true;
    public List<AdminArticleAttributeDto> Attributes { get; set; } = [];
    public List<UpsertAdminVariantRequest> Variants { get; set; } = [];
}

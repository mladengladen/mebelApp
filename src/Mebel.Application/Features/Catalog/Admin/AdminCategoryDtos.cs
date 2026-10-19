namespace Mebel.Application.Features.Catalog.Admin;

public sealed record AdminCategoryDto(
    int Id,
    int? ParentId,
    string Name,
    string? NameEn,
    string Slug,
    int SortOrder,
    bool IsActive,
    int ArticleCount,
    int ChildCount);

public sealed class UpsertAdminCategoryRequest
{
    public int? ParentId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public string? Slug { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

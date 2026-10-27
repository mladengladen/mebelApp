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

    /// <summary>
    /// Optional. On create (or when the parent changes) a null value appends the category to the end of its siblings;
    /// on update a null value keeps the current position.
    /// </summary>
    public int? SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

/// <summary>Reorders sibling categories (drag and drop). Listed ids come first, in the given order.</summary>
public sealed class ReorderCategoriesRequest
{
    /// <summary>Parent of the siblings being ordered; null for top-level categories.</summary>
    public int? ParentId { get; set; }

    /// <summary>Category ids in the desired order. Siblings not listed keep their relative order after these.</summary>
    public List<int> OrderedIds { get; set; } = [];
}

using Mebel.Application.Features.Catalog.Dtos;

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
    /// <summary>Article default price.</summary>
    decimal Price,
    string? ThumbUrl,
    DateTime CreatedAt);

public sealed record AdminArticleListResponse(
    IReadOnlyList<AdminArticleListItemDto> Items,
    int TotalCount,
    int Page,
    int PageSize,
    /// <summary>Counts for filter chips; respect search/category, ignore isActive.</summary>
    int AllCount,
    int ActiveCount,
    int InactiveCount);

public sealed class SetAdminArticleActiveRequest
{
    public bool IsActive { get; set; }
}

public sealed record AdminArticleActiveDto(int Id, bool IsActive);

/// <summary>Bilingual key/value specification row shown on the article page.</summary>
public sealed record AdminArticleAttributeDto(string Key, string? KeyEn, string Value, string? ValueEn);

public sealed record AdminArticleImageDto(
    int Id,
    int SortOrder,
    string ImgPath,
    string? FillColor,
    ImageUrlsDto Urls);

public sealed record AdminVariantDto(
    int? Id,
    string? Name,
    /// <summary>Effective SKU (custom or auto-generated).</summary>
    string Sku,
    string? CustomSku,
    int? FabricMaterialId,
    int? FabricId,
    int? ColorId,
    /// <summary>Override of the article price; null = uses the article default.</summary>
    decimal? CustomPrice,
    decimal? CustomWidth,
    decimal? CustomHeight,
    decimal? CustomDepth,
    /// <summary>CustomPrice ?? article price.</summary>
    decimal EffectivePrice,
    /// <summary>Custom dimension ?? article default (null when neither is set).</summary>
    decimal? EffectiveWidth,
    decimal? EffectiveHeight,
    decimal? EffectiveDepth,
    bool IsActive,
    bool IsDefault,
    int? ImageId,
    IReadOnlyList<int> ImageIds,
    ImageUrlsDto? Image,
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
    /// <summary>Derived default image path (default variant's image, else first gallery image).</summary>
    string? ImgPath,
    string? ThumbUrl,
    string? CardUrl,
    string? FullUrl,
    IReadOnlyList<AdminArticleImageDto> Images,
    IReadOnlyList<AdminArticleAttributeDto> Specifications,
    decimal? Width,
    decimal? Height,
    decimal? Depth,
    decimal Price,
    /// <summary>Structure materials (article-level only).</summary>
    IReadOnlyList<int> MaterialIds,
    /// <summary>Fabric-material options offered for variants.</summary>
    IReadOnlyList<int> FabricMaterialIds,
    IReadOnlyList<int> FabricIds,
    IReadOnlyList<int> ColorIds,
    IReadOnlyList<AdminVariantDto> Variants,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

/// <summary>Result of a staging upload; pass <see cref="StagingId"/> in the article upsert request.</summary>
public sealed record StagedImageDto(Guid StagingId, ImageUrlsDto Urls);

public sealed class UpsertAdminImageRequest
{
    /// <summary>Existing gallery image id (keeps the file). Leave null for a new image.</summary>
    public int? Id { get; set; }

    /// <summary>Id returned by POST /api/admin/articles/images/stage for a newly uploaded image.</summary>
    public Guid? StagingId { get; set; }

    /// <summary>Optional #RRGGBB background colour for cards.</summary>
    public string? FillColor { get; set; }
}

public sealed class UpsertAdminVariantRequest
{
    public int? Id { get; set; }

    /// <summary>Optional display label.</summary>
    public string? Name { get; set; }

    /// <summary>Optional. When empty the SKU is auto-generated.</summary>
    public string? CustomSku { get; set; }

    /// <summary>Must be one of the article's FabricMaterialIds (null = no fabric material).</summary>
    public int? FabricMaterialId { get; set; }

    /// <summary>Must be one of the article's FabricIds (null = no fabric).</summary>
    public int? FabricId { get; set; }

    /// <summary>Must be one of the article's ColorIds (null = no colour).</summary>
    public int? ColorId { get; set; }

    /// <summary>Null = use the article price.</summary>
    public decimal? CustomPrice { get; set; }

    /// <summary>Null = use the article default dimension.</summary>
    public decimal? CustomWidth { get; set; }
    public decimal? CustomHeight { get; set; }
    public decimal? CustomDepth { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>At most one variant may be flagged; when none is, the first active variant becomes the default.</summary>
    public bool IsDefault { get; set; }

    /// <summary>Existing gallery image of this article (legacy single-image; used when <see cref="Images"/> is null).</summary>
    public int? ImageId { get; set; }

    /// <summary>StagingId of an image listed in the same request's Images (for images not saved yet).</summary>
    public Guid? ImageStagingId { get; set; }

    /// <summary>
    /// Ordered multi-image links. When non-null, replaces the variant's image set.
    /// Null falls back to <see cref="ImageId"/> / <see cref="ImageStagingId"/>.
    /// </summary>
    public List<UpsertAdminImageRequest>? Images { get; set; }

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
    public List<AdminArticleAttributeDto> Specifications { get; set; } = [];

    /// <summary>Default dimensions in cm (variants may override).</summary>
    public decimal? Width { get; set; }
    public decimal? Height { get; set; }
    public decimal? Depth { get; set; }

    /// <summary>Default price (variants may override with CustomPrice).</summary>
    public decimal Price { get; set; }

    /// <summary>Structure material options offered for this article (not used on variants).</summary>
    public List<int> MaterialIds { get; set; } = [];

    /// <summary>Fabric-material options offered for this article (used by variants).</summary>
    public List<int> FabricMaterialIds { get; set; } = [];

    /// <summary>Fabric options offered for this article (optional, may be empty).</summary>
    public List<int> FabricIds { get; set; } = [];

    /// <summary>Colour options offered for this article.</summary>
    public List<int> ColorIds { get; set; } = [];

    /// <summary>
    /// Authoritative ordered gallery (list order = sort order; omitted images are removed).
    /// Null leaves the gallery untouched.
    /// </summary>
    public List<UpsertAdminImageRequest>? Images { get; set; }
    public List<UpsertAdminVariantRequest> Variants { get; set; } = [];
}

using Mebel.Application.Features.Pricing;

namespace Mebel.Application.Features.Catalog.Dtos;

public sealed record ImageUrlsDto(string? Thumbnail, string? Card, string? Full);

public sealed record CategoryDto(
    int Id,
    string Name,
    string Slug,
    int? ParentId,
    int SortOrder,
    IReadOnlyList<CategoryDto> Children);

public sealed record FilterOptionDto(int Id, string Name, string? HexCode);

/// <summary>
/// Filter values present on active articles (scoped to a category when categorySlug is given).
/// Ranges are null when no article has the value. Prices are the final (post-promotion) card prices.
/// Dimension ranges use effective variant values (custom ?? article default).
/// </summary>
public sealed record FilterOptionsDto(
    IReadOnlyList<FilterOptionDto> Colors,
    /// <summary>Structure materials present on active articles (article-level).</summary>
    IReadOnlyList<FilterOptionDto> Materials,
    /// <summary>Fabric materials used by active variants.</summary>
    IReadOnlyList<FilterOptionDto> FabricMaterials,
    IReadOnlyList<FilterOptionDto> Fabrics,
    decimal? PriceMin,
    decimal? PriceMax,
    decimal? WidthMin,
    decimal? WidthMax,
    decimal? HeightMin,
    decimal? HeightMax,
    decimal? DepthMin,
    decimal? DepthMax,
    /// <summary>True when at least one orderable variant exists (stock is no longer tracked).</summary>
    bool HasInStock);

public sealed record ArticleCardDto(
    int Id,
    string Name,
    string Slug,
    string CategorySlug,
    ImageUrlsDto Images,
    string? ImageFillColor,
    /// <summary>Color of the variant whose image is shown: the filtered color when a color filter matched, else the default variant's color. Use as ?color= on the article link.</summary>
    int? PreselectColorId,
    PriceDto Price,
    bool ShowFrom,
    StockStateDto StockState,
    bool HasPromotion);

public sealed record PagedArticlesDto(
    IReadOnlyList<ArticleCardDto> Items,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages);

public sealed record ArticleAttributeDto(string Key, string Value);

/// <summary>A colour option (HexCode is the swatch colour).</summary>
public sealed record VariantOptionDto(int Id, string Name, string? HexCode);

/// <summary>A material option.</summary>
public sealed record MaterialOptionDto(int Id, string Name);

/// <summary>A fabric option with optional representative colour and swatch image.</summary>
public sealed record FabricOptionDto(int Id, string Name, string? HexCode, string? ImageUrl);

public sealed record ArticleImageDto(int Id, int SortOrder, ImageUrlsDto Images, string? FillColor);

public sealed record ArticleVariantDto(
    int Id,
    string Sku,
    /// <summary>Optional variant label.</summary>
    string? Name,
    int? FabricMaterialId,
    string? FabricMaterialName,
    int? FabricId,
    string? FabricName,
    int? ColorId,
    string? ColorName,
    /// <summary>Effective dimensions (variant override ?? article default).</summary>
    decimal? Width,
    decimal? Height,
    decimal? Depth,
    /// <summary>Formatted dimensions, e.g. "200 x 90 x 80 cm".</summary>
    string? Dimensions,
    bool IsDefault,
    int? ImageId,
    /// <summary>Ordered gallery image ids for this variant.</summary>
    IReadOnlyList<int> ImageIds,
    /// <summary>The variant's primary gallery image; null means use the article default image.</summary>
    ImageUrlsDto? Image,
    string? ImageFillColor,
    PriceDto Price,
    StockStateDto StockState,
    bool IsActive);

public sealed record ArticleDetailsDto(
    int Id,
    string Name,
    string Slug,
    string? Description,
    string CategoryName,
    string CategorySlug,
    /// <summary>Default image (default variant's image, else first gallery image).</summary>
    ImageUrlsDto Images,
    string? ImageFillColor,
    IReadOnlyList<ArticleImageDto> Gallery,
    IReadOnlyList<ArticleAttributeDto> Specifications,
    /// <summary>Structure materials selected on the article (not a variant combo axis).</summary>
    IReadOnlyList<MaterialOptionDto> AvailableMaterials,
    /// <summary>Fabric materials used by the article's active variants.</summary>
    IReadOnlyList<MaterialOptionDto> AvailableFabricMaterials,
    IReadOnlyList<FabricOptionDto> AvailableFabrics,
    IReadOnlyList<VariantOptionDto> AvailableColors,
    IReadOnlyList<ArticleVariantDto> Variants,
    int? DefaultVariantId,
    PriceDto Price,
    bool ShowFrom,
    StockStateDto StockState);

public sealed record BannerDto(
    int PromotionId,
    string Name,
    string? ImageUrl,
    string? ArticleSlug);

public sealed record SuggestArticleDto(
    int Id,
    /// <summary>Display name; may be "Article — Variant" when the query matched a variant/option.</summary>
    string Name,
    string Slug,
    string CategorySlug,
    string? ThumbnailUrl,
    PriceDto Price,
    /// <summary>When the match was a specific colour/variant, open details with ?color=.</summary>
    int? PreselectColorId = null);

public sealed record SuggestCategoryDto(
    int Id,
    string Name,
    string Slug,
    string? ParentName);

public sealed record SuggestResultDto(
    IReadOnlyList<SuggestArticleDto> Articles,
    IReadOnlyList<SuggestCategoryDto> Categories);

public sealed record ArticleListQuery(
    string? CategorySlug,
    string? Search,
    decimal? MinPrice,
    decimal? MaxPrice,
    IReadOnlyList<int>? ColorIds,
    /// <summary>Filter by structure materials (article-level ArticleMaterials).</summary>
    IReadOnlyList<int>? MaterialIds,
    /// <summary>Filter by fabric materials on variants.</summary>
    IReadOnlyList<int>? FabricMaterialIds,
    IReadOnlyList<int>? FabricIds,
    decimal? MinWidth,
    decimal? MaxWidth,
    decimal? MinHeight,
    decimal? MaxHeight,
    decimal? MinDepth,
    decimal? MaxDepth,
    bool? InStockOnly,
    string Sort,
    int Page,
    int PageSize,
    string Language);

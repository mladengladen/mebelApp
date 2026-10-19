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

public sealed record FilterOptionsDto(
    IReadOnlyList<FilterOptionDto> Colors,
    IReadOnlyList<FilterOptionDto> Sizes,
    IReadOnlyList<FilterOptionDto> Angles);

public sealed record ArticleCardDto(
    int Id,
    string Name,
    string Slug,
    string CategorySlug,
    ImageUrlsDto Images,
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

public sealed record VariantOptionDto(int Id, string Name, string? HexCode);

public sealed record ArticleVariantDto(
    int Id,
    string Sku,
    int? SizeId,
    int? ColorId,
    int? AngleId,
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
    ImageUrlsDto Images,
    IReadOnlyList<ArticleAttributeDto> Attributes,
    IReadOnlyList<VariantOptionDto> AvailableSizes,
    IReadOnlyList<VariantOptionDto> AvailableColors,
    IReadOnlyList<VariantOptionDto> AvailableAngles,
    IReadOnlyList<ArticleVariantDto> Variants,
    PriceDto Price,
    bool ShowFrom,
    StockStateDto StockState);

public sealed record BannerDto(
    int PromotionId,
    string Name,
    string? ImageUrl,
    string? ArticleSlug);

public sealed record ArticleListQuery(
    string? CategorySlug,
    string? Search,
    decimal? MinPrice,
    decimal? MaxPrice,
    IReadOnlyList<int>? ColorIds,
    IReadOnlyList<int>? SizeIds,
    IReadOnlyList<int>? AngleIds,
    bool? InStockOnly,
    string Sort,
    int Page,
    int PageSize,
    string Language);

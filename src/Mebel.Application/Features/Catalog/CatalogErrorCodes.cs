namespace Mebel.Application.Features.Catalog;

public static class CatalogErrorCodes
{
    public const string NotFound = "NotFound";
    public const string NameAlreadyExists = "NameAlreadyExists";
    public const string SlugAlreadyExists = "SlugAlreadyExists";
    public const string OptionInUse = "OptionInUse";
    public const string CategoryInUse = "CategoryInUse";
    public const string InvalidParentCategory = "InvalidParentCategory";
    public const string VariantAlreadyExists = "VariantAlreadyExists";
    public const string SkuAlreadyExists = "SkuAlreadyExists";
    public const string ConcurrencyConflict = "ConcurrencyConflict";
    public const string InvalidImage = "InvalidImage";
    public const string ImageTooLarge = "ImageTooLarge";
    public const string BannerImageRequired = "BannerImageRequired";
    public const string PromotionConflict = "PromotionConflict";
    public const string InvalidPromotionDates = "InvalidPromotionDates";
    public const string InvalidDiscountValue = "InvalidDiscountValue";
    public const string TranslationUnavailable = "TranslationUnavailable";
    public const string ValidationFailed = "ValidationFailed";
    public const string InvalidImageRatio = "InvalidImageRatio";
    public const string ImageTooSmall = "ImageTooSmall";
    public const string ImageNotFound = "ImageNotFound";
    public const string InvalidFabric = "InvalidFabric";
    public const string InvalidMaterial = "InvalidMaterial";
    public const string InvalidFabricMaterial = "InvalidFabricMaterial";
    public const string InvalidColor = "InvalidColor";
    /// <summary>A variant references a fabric material/fabric/colour that is not in the article's selected lists.</summary>
    public const string VariantOptionNotAllowed = "VariantOptionNotAllowed";
    /// <summary>The article tries to drop a fabric material/fabric/colour that a variant still uses.</summary>
    public const string OptionInUseByVariant = "OptionInUseByVariant";
    public const string InvalidReorder = "InvalidReorder";
    public const string DefaultVariantRequired = "DefaultVariantRequired";
    public const string MultipleDefaultVariants = "MultipleDefaultVariants";
}

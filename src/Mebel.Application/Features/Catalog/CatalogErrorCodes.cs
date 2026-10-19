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
}

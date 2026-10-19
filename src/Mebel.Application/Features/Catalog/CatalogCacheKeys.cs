namespace Mebel.Application.Features.Catalog;

public static class CatalogCacheKeys
{
    public const string CategoriesEn = "categories:en";
    public const string CategoriesMk = "categories:mk";
    public const string FiltersEn = "filters:en";
    public const string FiltersMk = "filters:mk";
    public const string LowStockThreshold = "low-stock-threshold";

    public static IEnumerable<string> AllShopKeys()
    {
        yield return CategoriesEn;
        yield return CategoriesMk;
        yield return FiltersEn;
        yield return FiltersMk;
        yield return LowStockThreshold;
    }
}

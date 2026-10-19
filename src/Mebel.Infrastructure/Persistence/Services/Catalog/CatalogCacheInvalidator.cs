using Mebel.Application.Features.Catalog;
using Microsoft.Extensions.Caching.Memory;

namespace Mebel.Infrastructure.Persistence.Services.Catalog;

public static class CatalogCacheInvalidator
{
    public static void InvalidateShop(IMemoryCache cache)
    {
        foreach (var key in CatalogCacheKeys.AllShopKeys())
        {
            cache.Remove(key);
        }
    }
}

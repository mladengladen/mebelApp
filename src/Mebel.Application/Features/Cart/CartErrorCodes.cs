namespace Mebel.Application.Features.Cart;

public static class CartErrorCodes
{
    public const string OutOfStock = "OutOfStock";
    public const string QuantityExceedsStock = "QuantityExceedsStock";
    public const string PriceChanged = "PriceChanged";
    public const string Unavailable = "Unavailable";
    public const string InvalidFabric = "InvalidFabric";
    public const string MinimumOrderNotReached = "MinimumOrderNotReached";
    public const string CartEmpty = "CartEmpty";
    public const string QuantityInvalid = "QuantityInvalid";
    public const string OrderQuantityLimitExceeded = "OrderQuantityLimitExceeded";
}

namespace Mebel.Application.Features.Returns;

public static class ReturnErrorCodes
{
    public const string NotFound = "NotFound";
    public const string NotEligible = "ReturnNotEligible";
    public const string QuantityExceedsAvailable = "ReturnQuantityExceedsAvailable";
    /// <summary>Qty &lt; 1 or above remaining eligible (ordered minus already requested).</summary>
    public const string InvalidQuantity = "InvalidQuantity";
    public const string GuestNotAllowed = "ReturnGuestNotAllowed";
    public const string InvalidImage = "InvalidImage";
    public const string ImageTooLarge = "ImageTooLarge";
    public const string InvalidStatus = "InvalidReturnStatus";
    public const string ValidationFailed = "ValidationFailed";
}

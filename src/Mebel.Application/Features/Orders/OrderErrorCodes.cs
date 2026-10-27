namespace Mebel.Application.Features.Orders;

public static class OrderErrorCodes
{
    public const string TermsNotAccepted = "TermsNotAccepted";
    public const string IdempotencyKeyRequired = "IdempotencyKeyRequired";
    public const string IdempotencyKeyReused = "IdempotencyKeyReused";
    public const string TooManyOpenOrders = "TooManyOpenOrders";
    public const string OrderQuantityLimitExceeded = "OrderQuantityLimitExceeded";
    public const string OrderingBlocked = "OrderingBlocked";
    public const string SettlementNotFound = "SettlementNotFound";
    public const string InvalidPhone = "InvalidPhone";
    public const string InvalidEmail = "InvalidEmail";
    public const string GuestContactRequired = "GuestContactRequired";
    public const string AddressRequired = "AddressRequired";
    public const string BotCheckFailed = "BotCheckFailed";
    public const string PaymentNotFound = "PaymentNotFound";
    public const string PaymentAlreadyFinalized = "PaymentAlreadyFinalized";
    public const string MockPaymentDisabled = "MockPaymentDisabled";
    public const string StorePickupDisabled = "StorePickupDisabled";
    public const string OrderNotFound = "OrderNotFound";
    public const string CancelNotAllowed = "CancelNotAllowed";
    public const string CancellationWindowPassed = "CancellationWindowPassed";
    public const string InvalidStatusTransition = "InvalidStatusTransition";
    public const string PaymentNotPaid = "PaymentNotPaid";
}

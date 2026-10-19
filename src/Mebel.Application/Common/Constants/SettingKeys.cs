namespace Mebel.Application.Common.Constants;

public static class SettingKeys
{
    public const string DeliveryFee = "DeliveryFee";
    public const string FreeDeliveryThreshold = "FreeDeliveryThreshold";
    public const string MinimumOrderAmount = "MinimumOrderAmount";
    public const string VatRatePercent = "VatRatePercent";
    public const string CancellationWindowMinutes = "CancellationWindowMinutes";
    public const string ReturnWindowDays = "ReturnWindowDays";
    public const string GuestSessionDays = "GuestSessionDays";
    public const string PaymentTimeoutMinutes = "PaymentTimeoutMinutes";
    public const string AllowDeletedSlugReuse = "AllowDeletedSlugReuse";
    public const string LowStockThreshold = "LowStockThreshold";
    public const string SellerCompanyName = "SellerCompanyName";
    public const string SellerTaxNumber = "SellerTaxNumber";
    public const string SellerAddress = "SellerAddress";
    public const string StoreAddress = "StoreAddress";
    public const string ContactEmail = "ContactEmail";
    public const string ContactPhone = "ContactPhone";
    /// <summary>When true/1, checkout offers store pickup; otherwise delivery only.</summary>
    public const string AllowStorePickup = "AllowStorePickup";
}

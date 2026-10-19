namespace Mebel.Application.Features.Settings;

public sealed record AdminSettingsResponse(
    string DeliveryFee,
    string FreeDeliveryThreshold,
    string MinimumOrderAmount,
    string VatRatePercent,
    int CancellationWindowMinutes,
    int ReturnWindowDays,
    int GuestSessionDays,
    int PaymentTimeoutMinutes,
    bool AllowDeletedSlugReuse,
    int LowStockThreshold,
    bool AllowStorePickup,
    string SellerCompanyName,
    string SellerTaxNumber,
    string SellerAddress,
    string StoreAddress,
    string ContactEmail,
    string ContactPhone);

public sealed class UpdateAdminSettingsRequest
{
    public string DeliveryFee { get; set; } = "0";
    public string FreeDeliveryThreshold { get; set; } = "0";
    public string MinimumOrderAmount { get; set; } = "0";
    public string VatRatePercent { get; set; } = "0";
    public int CancellationWindowMinutes { get; set; } = 60;
    public int ReturnWindowDays { get; set; } = 14;
    public int GuestSessionDays { get; set; } = 7;
    public int PaymentTimeoutMinutes { get; set; } = 30;
    public bool AllowDeletedSlugReuse { get; set; } = true;
    public int LowStockThreshold { get; set; } = 5;
    public bool AllowStorePickup { get; set; } = true;
    public string SellerCompanyName { get; set; } = string.Empty;
    public string SellerTaxNumber { get; set; } = string.Empty;
    public string SellerAddress { get; set; } = string.Empty;
    public string StoreAddress { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
}

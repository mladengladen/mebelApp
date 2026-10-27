namespace Mebel.Application.Features.Settings;

public sealed record PublicSettingsResponse(
    string DeliveryFee,
    string FreeDeliveryThreshold,
    string MinimumOrderAmount,
    string VatRatePercent,
    string StoreAddress,
    string ContactEmail,
    string ContactPhone,
    string SellerCompanyName,
    string SellerTaxNumber,
    string SellerAddress,
    bool AllowStorePickup);

using Mebel.Application.Features.Settings;
using Mebel.Application.Features.Settings.Validators;
using Xunit;

namespace Mebel.Application.Tests.Settings;

public sealed class UpdateAdminSettingsRequestValidatorTests
{
    private readonly UpdateAdminSettingsRequestValidator _validator = new();

    [Fact]
    public void ValidRequest_Passes()
    {
        var result = _validator.Validate(new UpdateAdminSettingsRequest
        {
            DeliveryFee = "300",
            FreeDeliveryThreshold = "5000",
            MinimumOrderAmount = "500",
            VatRatePercent = "18",
            CancellationWindowMinutes = 60,
            AllowStorePickup = false,
        });
        Assert.True(result.IsValid);
    }

    [Fact]
    public void NegativeCancellationWindow_Fails()
    {
        var result = _validator.Validate(new UpdateAdminSettingsRequest
        {
            CancellationWindowMinutes = -1,
        });
        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(UpdateAdminSettingsRequest.CancellationWindowMinutes));
    }

    [Fact]
    public void VatOver100_Fails()
    {
        var result = _validator.Validate(new UpdateAdminSettingsRequest
        {
            VatRatePercent = "101",
        });
        Assert.False(result.IsValid);
    }
}

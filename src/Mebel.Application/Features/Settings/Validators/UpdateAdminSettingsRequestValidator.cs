using FluentValidation;

namespace Mebel.Application.Features.Settings.Validators;

public sealed class UpdateAdminSettingsRequestValidator : AbstractValidator<UpdateAdminSettingsRequest>
{
    public UpdateAdminSettingsRequestValidator()
    {
        RuleFor(x => x.DeliveryFee).Must(BeNonNegativeDecimal).WithMessage("DeliveryFee must be a non-negative number.");
        RuleFor(x => x.FreeDeliveryThreshold).Must(BeNonNegativeDecimal).WithMessage("FreeDeliveryThreshold must be a non-negative number.");
        RuleFor(x => x.MinimumOrderAmount).Must(BeNonNegativeDecimal).WithMessage("MinimumOrderAmount must be a non-negative number.");
        RuleFor(x => x.VatRatePercent)
            .Must(BeNonNegativeDecimal)
            .WithMessage("VatRatePercent must be a number.")
            .Must(v => decimal.TryParse(v, out var d) && d is >= 0 and <= 100)
            .WithMessage("VatRatePercent must be between 0 and 100.");
        RuleFor(x => x.CancellationWindowMinutes).GreaterThanOrEqualTo(0);
        RuleFor(x => x.ReturnWindowDays).GreaterThanOrEqualTo(0);
        RuleFor(x => x.GuestSessionDays).GreaterThan(0);
        RuleFor(x => x.PaymentTimeoutMinutes).GreaterThan(0);
        RuleFor(x => x.LowStockThreshold).GreaterThanOrEqualTo(0);
        RuleFor(x => x.SellerCompanyName).MaximumLength(200);
        RuleFor(x => x.SellerTaxNumber).MaximumLength(50);
        RuleFor(x => x.SellerAddress).MaximumLength(500);
        RuleFor(x => x.StoreAddress).MaximumLength(500);
        RuleFor(x => x.ContactEmail).MaximumLength(256);
        RuleFor(x => x.ContactPhone).MaximumLength(30);
    }

    private static bool BeNonNegativeDecimal(string? value)
        => decimal.TryParse(value, out var d) && d >= 0;
}

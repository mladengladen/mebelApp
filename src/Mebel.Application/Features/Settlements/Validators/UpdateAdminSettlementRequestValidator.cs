using FluentValidation;

namespace Mebel.Application.Features.Settlements.Validators;

public sealed class UpdateAdminSettlementRequestValidator : AbstractValidator<UpdateAdminSettlementRequest>
{
    public UpdateAdminSettlementRequestValidator()
    {
        RuleFor(x => x.Name).MaximumLength(200);
        RuleFor(x => x.Municipality).MaximumLength(200);
        When(x => x.Name != null, () => RuleFor(x => x.Name!).NotEmpty());
        RuleFor(x => x.DeliveryFee)
            .Must(BeNullOrNonNegativeDecimal)
            .WithMessage("DeliveryFee must be empty (use global) or a non-negative number.");
    }

    private static bool BeNullOrNonNegativeDecimal(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return true;
        }

        return decimal.TryParse(value.Trim(), out var n) && n >= 0;
    }
}

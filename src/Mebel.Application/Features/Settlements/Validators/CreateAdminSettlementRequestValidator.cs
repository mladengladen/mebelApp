using FluentValidation;

namespace Mebel.Application.Features.Settlements.Validators;

public sealed class CreateAdminSettlementRequestValidator : AbstractValidator<CreateAdminSettlementRequest>
{
    public CreateAdminSettlementRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Municipality).MaximumLength(200);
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

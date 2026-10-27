using FluentValidation;
using Mebel.Application.Common.Options;
using Microsoft.Extensions.Options;

namespace Mebel.Application.Features.Returns.Validators;

public sealed class CreateReturnRequestValidator : AbstractValidator<CreateReturnRequestBody>
{
    public CreateReturnRequestValidator(IOptions<ReturnsOptions> options)
    {
        var max = Math.Clamp(options.Value.ReasonMaxLength, 1, 2000);
        RuleFor(x => x.OrderItemId).GreaterThan(0);
        RuleFor(x => x.Quantity).GreaterThan(0);
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(max);
    }
}

public sealed class AdminUpdateReturnStatusRequestValidator : AbstractValidator<AdminUpdateReturnStatusRequest>
{
    public AdminUpdateReturnStatusRequestValidator()
    {
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.AdminNote).MaximumLength(1000).When(x => x.AdminNote is not null);
    }
}

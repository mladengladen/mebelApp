using FluentValidation;
using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Orders.Validators;

public sealed class AdminChangeOrderStatusRequestValidator : AbstractValidator<AdminChangeOrderStatusRequest>
{
    public AdminChangeOrderStatusRequestValidator()
    {
        RuleFor(x => x.NewStatus).IsInEnum();
        RuleFor(x => x.Note).MaximumLength(500).When(x => x.Note is not null);
    }
}

using FluentValidation;
using Mebel.Application.Features.Profile.Dtos;

namespace Mebel.Application.Features.Profile.Validators;

public sealed class UpdateProfileRequestValidator : AbstractValidator<UpdateProfileRequest>
{
    public UpdateProfileRequestValidator()
    {
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Phone).MaximumLength(30).When(x => x.Phone is not null);
        RuleFor(x => x.PreferredLanguage).NotEmpty().MaximumLength(5);
    }
}

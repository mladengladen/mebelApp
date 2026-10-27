using FluentValidation;

namespace Mebel.Application.Features.Catalog.Admin.Validators;

public sealed class UpsertAdminCategoryRequestValidator : AbstractValidator<UpsertAdminCategoryRequest>
{
    public UpsertAdminCategoryRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameEn).MaximumLength(200).When(x => x.NameEn is not null);
        RuleFor(x => x.Slug).MaximumLength(200).When(x => !string.IsNullOrWhiteSpace(x.Slug));
        RuleFor(x => x.SortOrder).GreaterThanOrEqualTo(0).When(x => x.SortOrder is not null);
    }
}

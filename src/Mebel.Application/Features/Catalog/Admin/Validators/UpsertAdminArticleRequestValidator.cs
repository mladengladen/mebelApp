using FluentValidation;

namespace Mebel.Application.Features.Catalog.Admin.Validators;

public sealed class UpsertAdminArticleRequestValidator : AbstractValidator<UpsertAdminArticleRequest>
{
    public UpsertAdminArticleRequestValidator()
    {
        RuleFor(x => x.CategoryId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameEn).MaximumLength(200).When(x => x.NameEn is not null);
        RuleFor(x => x.Slug).MaximumLength(200).When(x => !string.IsNullOrWhiteSpace(x.Slug));
        RuleFor(x => x.Description).MaximumLength(4000).When(x => x.Description is not null);
        RuleFor(x => x.DescriptionEn).MaximumLength(4000).When(x => x.DescriptionEn is not null);
        RuleForEach(x => x.Variants).ChildRules(v =>
        {
            v.RuleFor(x => x.Sku).NotEmpty().MaximumLength(64).When(x => !x.Delete);
            v.RuleFor(x => x.Price).GreaterThanOrEqualTo(0).When(x => !x.Delete);
            v.RuleFor(x => x.Stock).GreaterThanOrEqualTo(0).When(x => !x.Delete);
        });
        RuleForEach(x => x.Attributes).ChildRules(a =>
        {
            a.RuleFor(x => x.Key).NotEmpty().MaximumLength(100);
            a.RuleFor(x => x.Value).NotEmpty().MaximumLength(500);
        });
    }
}

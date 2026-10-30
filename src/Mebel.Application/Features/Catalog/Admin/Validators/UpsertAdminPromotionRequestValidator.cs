using FluentValidation;
using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Catalog.Admin.Validators;

public sealed class UpsertAdminPromotionRequestValidator : AbstractValidator<UpsertAdminPromotionRequest>
{
    public UpsertAdminPromotionRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameEn).MaximumLength(200).When(x => x.NameEn is not null);
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Articles).NotEmpty();
        RuleForEach(x => x.Articles).ChildRules(a =>
        {
            a.RuleFor(x => x.ArticleId).GreaterThan(0);
            a.RuleFor(x => x.DiscountType).IsInEnum();
            a.RuleFor(x => x.Value).GreaterThan(0);
            a.RuleFor(x => x.Value)
                .InclusiveBetween(1, 100)
                .When(x => x.DiscountType == DiscountType.Percent);
        });
        RuleFor(x => x)
            .Must(x => !x.IsLimited || (x.StartDate.HasValue && x.EndDate.HasValue && x.EndDate > x.StartDate))
            .WithMessage("Limited promotions require start and end dates with end after start.");
    }
}

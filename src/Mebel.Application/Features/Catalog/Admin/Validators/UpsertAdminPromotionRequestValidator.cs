using FluentValidation;
using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Catalog.Admin.Validators;

public sealed class UpsertAdminPromotionRequestValidator : AbstractValidator<UpsertAdminPromotionRequest>
{
    public UpsertAdminPromotionRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameEn).MaximumLength(200).When(x => x.NameEn is not null);
        RuleFor(x => x.Value).GreaterThan(0);
        RuleFor(x => x.DiscountType).IsInEnum();
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.ArticleIds).NotEmpty();
        RuleFor(x => x.Value)
            .InclusiveBetween(1, 100)
            .When(x => x.DiscountType == DiscountType.Percent);
        RuleFor(x => x)
            .Must(x => !x.IsLimited || (x.StartDate.HasValue && x.EndDate.HasValue && x.EndDate > x.StartDate))
            .WithMessage("Limited promotions require start and end dates with end after start.");
    }
}

using FluentValidation;

namespace Mebel.Application.Features.Catalog.Admin.Validators;

public sealed class UpsertAdminArticleRequestValidator : AbstractValidator<UpsertAdminArticleRequest>
{
    private const string HexColorPattern = "^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$";

    public UpsertAdminArticleRequestValidator()
    {
        RuleFor(x => x.CategoryId).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NameEn).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Slug).MaximumLength(200).When(x => !string.IsNullOrWhiteSpace(x.Slug));
        RuleFor(x => x.Description).MaximumLength(4000).When(x => x.Description is not null);
        RuleFor(x => x.DescriptionEn).MaximumLength(4000).When(x => x.DescriptionEn is not null);
        RuleFor(x => x.Price).GreaterThanOrEqualTo(0).LessThanOrEqualTo(100_000_000m);
        RuleFor(x => x.Width).GreaterThan(0).LessThanOrEqualTo(100000).When(x => x.Width is not null);
        RuleFor(x => x.Height).GreaterThan(0).LessThanOrEqualTo(100000).When(x => x.Height is not null);
        RuleFor(x => x.Depth).GreaterThan(0).LessThanOrEqualTo(100000).When(x => x.Depth is not null);
        RuleFor(x => x.MaterialIds).NotNull().Must(ids => ids.All(id => id > 0));
        RuleFor(x => x.FabricMaterialIds).NotNull().Must(ids => ids.All(id => id > 0));
        RuleFor(x => x.FabricIds).NotNull().Must(ids => ids.All(id => id > 0));
        RuleFor(x => x.ColorIds).NotNull().Must(ids => ids.All(id => id > 0));

        RuleFor(x => x.Images)
            .Must(images => images is null || images.Count <= 30)
            .WithMessage("An article can have at most 30 images.");
        RuleForEach(x => x.Images).ChildRules(i =>
        {
            i.RuleFor(x => x.FillColor)
                .Matches(HexColorPattern)
                .When(x => !string.IsNullOrWhiteSpace(x.FillColor));
            i.RuleFor(x => x)
                .Must(x => x.Id is not null || x.StagingId is not null)
                .WithMessage("Each image needs an id or a stagingId.");
        });
        RuleForEach(x => x.Variants).ChildRules(v =>
        {
            v.RuleFor(x => x.CustomSku).MaximumLength(64).When(x => !x.Delete && x.CustomSku is not null);
            v.RuleFor(x => x.Name).MaximumLength(200).When(x => !x.Delete && x.Name is not null);
            v.RuleFor(x => x.CustomPrice).GreaterThanOrEqualTo(0).LessThanOrEqualTo(100_000_000m).When(x => !x.Delete && x.CustomPrice is not null);
            v.RuleFor(x => x.CustomWidth).GreaterThan(0).LessThanOrEqualTo(100000).When(x => !x.Delete && x.CustomWidth is not null);
            v.RuleFor(x => x.CustomHeight).GreaterThan(0).LessThanOrEqualTo(100000).When(x => !x.Delete && x.CustomHeight is not null);
            v.RuleFor(x => x.CustomDepth).GreaterThan(0).LessThanOrEqualTo(100000).When(x => !x.Delete && x.CustomDepth is not null);
        });
        RuleForEach(x => x.Specifications).ChildRules(a =>
        {
            a.RuleFor(x => x.Key).NotEmpty().MaximumLength(100);
            a.RuleFor(x => x.KeyEn).MaximumLength(100).When(x => !string.IsNullOrWhiteSpace(x.KeyEn));
            a.RuleFor(x => x.Value).NotEmpty().MaximumLength(300);
            a.RuleFor(x => x.ValueEn).MaximumLength(300).When(x => !string.IsNullOrWhiteSpace(x.ValueEn));
        });
    }
}

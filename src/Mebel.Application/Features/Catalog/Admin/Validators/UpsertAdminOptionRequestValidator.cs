using FluentValidation;

namespace Mebel.Application.Features.Catalog.Admin.Validators;

public sealed class UpsertAdminOptionRequestValidator : AbstractValidator<UpsertAdminOptionRequest>
{
    public UpsertAdminOptionRequestValidator()
    {
        RuleFor(x => x.NameMk).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameEn).MaximumLength(100).When(x => x.NameEn is not null);
        RuleFor(x => x.HexCode)
            .Matches("^#[0-9A-Fa-f]{6}$")
            .When(x => !string.IsNullOrWhiteSpace(x.HexCode));
        RuleFor(x => x.SortOrder).GreaterThanOrEqualTo(0);
    }
}

public sealed class TranslateRequestValidator : AbstractValidator<TranslateRequest>
{
    public TranslateRequestValidator()
    {
        RuleFor(x => x.Text).NotEmpty().MaximumLength(2000);
    }
}

public sealed class UpsertAdminMaterialRequestValidator : AbstractValidator<UpsertAdminMaterialRequest>
{
    public UpsertAdminMaterialRequestValidator()
    {
        RuleFor(x => x.NameMk).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameEn).MaximumLength(100).When(x => x.NameEn is not null);
        RuleFor(x => x.SortOrder).GreaterThanOrEqualTo(0);
    }
}

public sealed class UpsertAdminFabricRequestValidator : AbstractValidator<UpsertAdminFabricRequest>
{
    public UpsertAdminFabricRequestValidator()
    {
        RuleFor(x => x.NameMk).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameEn).MaximumLength(100).When(x => x.NameEn is not null);
        RuleFor(x => x.HexCode)
            .Matches("^#[0-9A-Fa-f]{6}$")
            .When(x => !string.IsNullOrWhiteSpace(x.HexCode));
        RuleFor(x => x.SortOrder).GreaterThanOrEqualTo(0);
    }
}

public sealed class UpsertAdminFabricMaterialRequestValidator : AbstractValidator<UpsertAdminFabricMaterialRequest>
{
    public UpsertAdminFabricMaterialRequestValidator()
    {
        RuleFor(x => x.NameMk).NotEmpty().MaximumLength(100);
        RuleFor(x => x.NameEn).MaximumLength(100).When(x => x.NameEn is not null);
        RuleFor(x => x.SortOrder).GreaterThanOrEqualTo(0);
    }
}

using FluentValidation;
using Mebel.Application.Features.Addresses.Dtos;

namespace Mebel.Application.Features.Addresses.Validators;

public sealed class UpsertAddressRequestValidator : AbstractValidator<UpsertAddressRequest>
{
    public UpsertAddressRequestValidator()
    {
        // Contact fields may be omitted; AddressService fills them from the user profile.
        RuleFor(x => x.FirstName).MaximumLength(100).When(x => !string.IsNullOrWhiteSpace(x.FirstName));
        RuleFor(x => x.LastName).MaximumLength(100).When(x => !string.IsNullOrWhiteSpace(x.LastName));
        RuleFor(x => x.Phone).MaximumLength(30).When(x => !string.IsNullOrWhiteSpace(x.Phone));
        RuleFor(x => x.AdditionalPhone).MaximumLength(30).When(x => x.AdditionalPhone is not null);
        RuleFor(x => x.SettlementId).GreaterThan(0);
        RuleFor(x => x.Label).MaximumLength(50).When(x => x.Label is not null);
        RuleFor(x => x.Street).MaximumLength(300).When(x => x.Street is not null);
        RuleFor(x => x.StreetNumber).MaximumLength(20).When(x => x.StreetNumber is not null);
        RuleFor(x => x.BuildingNumber).MaximumLength(20).When(x => x.BuildingNumber is not null);
        RuleFor(x => x.BlockEntrance).MaximumLength(20).When(x => x.BlockEntrance is not null);
        RuleFor(x => x.Apartment).MaximumLength(20).When(x => x.Apartment is not null);
    }
}

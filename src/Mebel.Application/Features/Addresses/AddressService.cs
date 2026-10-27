using Mebel.Application.Common.Exceptions;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Addresses.Dtos;
using Mebel.Domain.Entities;

namespace Mebel.Application.Features.Addresses;

public sealed class AddressService : IAddressService
{
    private readonly IAddressRepository _addresses;
    private readonly ISettlementRepository _settlements;
    private readonly IUserRepository _users;
    private readonly IUnitOfWork _uow;

    public AddressService(
        IAddressRepository addresses,
        ISettlementRepository settlements,
        IUserRepository users,
        IUnitOfWork uow)
    {
        _addresses = addresses;
        _settlements = settlements;
        _users = users;
        _uow = uow;
    }

    public async Task<IReadOnlyList<AddressResponse>> ListAsync(int userId, CancellationToken cancellationToken = default)
    {
        var list = await _addresses.ListByUserAsync(userId, cancellationToken);
        return list.Select(Map).ToList();
    }

    public async Task<AddressResponse> CreateAsync(int userId, UpsertAddressRequest request, CancellationToken cancellationToken = default)
    {
        await FillContactFromProfileAsync(userId, request, cancellationToken);
        var settlement = await RequireSettlementAsync(request.SettlementId, cancellationToken);
        if (request.IsDefault)
        {
            await _addresses.ClearDefaultAsync(userId, cancellationToken);
        }

        var address = MapToEntity(userId, request);
        _addresses.Add(address);
        await _uow.SaveChangesAsync(cancellationToken);
        address.Settlement = settlement;
        return Map(address);
    }

    public async Task<AddressResponse> UpdateAsync(int userId, int addressId, UpsertAddressRequest request, CancellationToken cancellationToken = default)
    {
        await FillContactFromProfileAsync(userId, request, cancellationToken);
        var address = await _addresses.GetByIdForUserAsync(addressId, userId, cancellationToken)
            ?? throw new NotFoundException();
        var settlement = await RequireSettlementAsync(request.SettlementId, cancellationToken);
        if (request.IsDefault)
        {
            await _addresses.ClearDefaultAsync(userId, cancellationToken);
        }

        Apply(address, request);
        await _uow.SaveChangesAsync(cancellationToken);
        address.Settlement = settlement;
        return Map(address);
    }

    public async Task DeleteAsync(int userId, int addressId, CancellationToken cancellationToken = default)
    {
        var address = await _addresses.GetByIdForUserAsync(addressId, userId, cancellationToken)
            ?? throw new NotFoundException();
        _addresses.Remove(address);
        await _uow.SaveChangesAsync(cancellationToken);
    }

    public async Task SetDefaultAsync(int userId, int addressId, CancellationToken cancellationToken = default)
    {
        var address = await _addresses.GetByIdForUserAsync(addressId, userId, cancellationToken)
            ?? throw new NotFoundException();
        await _addresses.ClearDefaultAsync(userId, cancellationToken);
        address.IsDefault = true;
        await _uow.SaveChangesAsync(cancellationToken);
    }

    private async Task FillContactFromProfileAsync(int userId, UpsertAddressRequest request, CancellationToken cancellationToken)
    {
        var user = await _users.GetByIdAsync(userId, cancellationToken)
            ?? throw new NotFoundException();

        if (string.IsNullOrWhiteSpace(request.FirstName))
        {
            request.FirstName = user.FirstName;
        }

        if (string.IsNullOrWhiteSpace(request.LastName))
        {
            request.LastName = user.LastName;
        }

        if (string.IsNullOrWhiteSpace(request.Phone))
        {
            request.Phone = user.Phone ?? string.Empty;
        }

        if (string.IsNullOrWhiteSpace(request.FirstName)
            || string.IsNullOrWhiteSpace(request.LastName)
            || string.IsNullOrWhiteSpace(request.Phone))
        {
            throw new BusinessException(
                "AddressContactIncomplete",
                "Add a phone number on your profile before saving an address.",
                400);
        }
    }

    private async Task<Settlement> RequireSettlementAsync(int settlementId, CancellationToken cancellationToken)
    {
        return await _settlements.GetActiveByIdAsync(settlementId, cancellationToken)
            ?? throw new BusinessException("SettlementNotFound", "Settlement was not found or is inactive.", 400);
    }

    private static Address MapToEntity(int userId, UpsertAddressRequest request)
    {
        var address = new Address { UserId = userId };
        Apply(address, request);
        return address;
    }

    private static void Apply(Address address, UpsertAddressRequest request)
    {
        address.Label = EmptyToNull(request.Label);
        address.FirstName = request.FirstName.Trim();
        address.LastName = request.LastName.Trim();
        address.Phone = request.Phone.Trim();
        address.AdditionalPhone = EmptyToNull(request.AdditionalPhone);
        address.SettlementId = request.SettlementId;
        address.Street = EmptyToNull(request.Street);
        address.StreetNumber = EmptyToNull(request.StreetNumber);
        address.BuildingNumber = EmptyToNull(request.BuildingNumber);
        address.BlockEntrance = EmptyToNull(request.BlockEntrance);
        address.Apartment = EmptyToNull(request.Apartment);
        address.IsDefault = request.IsDefault;
    }

    private static string? EmptyToNull(string? value)
        => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static AddressResponse Map(Address a) => new(
        a.Id,
        a.Label,
        a.FirstName,
        a.LastName,
        a.Phone,
        a.AdditionalPhone,
        a.SettlementId,
        a.Settlement?.Name,
        a.Street,
        a.StreetNumber,
        a.BuildingNumber,
        a.BlockEntrance,
        a.Apartment,
        a.IsDefault);
}

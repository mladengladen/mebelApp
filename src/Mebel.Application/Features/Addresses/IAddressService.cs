using Mebel.Application.Features.Addresses.Dtos;

namespace Mebel.Application.Features.Addresses;

public interface IAddressService
{
    Task<IReadOnlyList<AddressResponse>> ListAsync(int userId, CancellationToken cancellationToken = default);
    Task<AddressResponse> CreateAsync(int userId, UpsertAddressRequest request, CancellationToken cancellationToken = default);
    Task<AddressResponse> UpdateAsync(int userId, int addressId, UpsertAddressRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int userId, int addressId, CancellationToken cancellationToken = default);
    Task SetDefaultAsync(int userId, int addressId, CancellationToken cancellationToken = default);
}

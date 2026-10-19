using Mebel.Domain.Entities;

namespace Mebel.Application.Common.Interfaces;

public interface IAddressRepository
{
    Task<IReadOnlyList<Address>> ListByUserAsync(int userId, CancellationToken cancellationToken = default);
    Task<Address?> GetByIdForUserAsync(int addressId, int userId, CancellationToken cancellationToken = default);
    void Add(Address address);
    void Remove(Address address);
    Task ClearDefaultAsync(int userId, CancellationToken cancellationToken = default);
}

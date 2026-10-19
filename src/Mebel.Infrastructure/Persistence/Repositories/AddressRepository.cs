using Mebel.Application.Common.Interfaces;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Repositories;

public sealed class AddressRepository : IAddressRepository
{
    private readonly AppDbContext _db;

    public AddressRepository(AppDbContext db) => _db = db;

    public async Task<IReadOnlyList<Address>> ListByUserAsync(int userId, CancellationToken cancellationToken = default)
        => await _db.Addresses.AsNoTracking()
            .Include(a => a.Settlement)
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.IsDefault)
            .ThenBy(a => a.Id)
            .ToListAsync(cancellationToken);

    public Task<Address?> GetByIdForUserAsync(int addressId, int userId, CancellationToken cancellationToken = default)
        => _db.Addresses.AsTracking()
            .Include(a => a.Settlement)
            .FirstOrDefaultAsync(a => a.Id == addressId && a.UserId == userId, cancellationToken);

    public void Add(Address address) => _db.Addresses.Add(address);

    public void Remove(Address address) => _db.Addresses.Remove(address);

    public async Task ClearDefaultAsync(int userId, CancellationToken cancellationToken = default)
    {
        var defaults = await _db.Addresses.AsTracking()
            .Where(a => a.UserId == userId && a.IsDefault)
            .ToListAsync(cancellationToken);
        foreach (var address in defaults)
        {
            address.IsDefault = false;
        }
    }
}

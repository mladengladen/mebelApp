using Mebel.Application.Common.Interfaces;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Repositories;

public sealed class SettlementRepository : ISettlementRepository
{
    private readonly AppDbContext _db;

    public SettlementRepository(AppDbContext db) => _db = db;

    public Task<Settlement?> GetActiveByIdAsync(int id, CancellationToken cancellationToken = default)
        => _db.Settlements.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id && s.IsActive, cancellationToken);
}

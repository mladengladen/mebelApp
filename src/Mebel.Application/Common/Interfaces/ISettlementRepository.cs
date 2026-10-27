using Mebel.Domain.Entities;

namespace Mebel.Application.Common.Interfaces;

public interface ISettlementRepository
{
    Task<Settlement?> GetActiveByIdAsync(int id, CancellationToken cancellationToken = default);
}

namespace Mebel.Application.Features.Settlements;

public interface ISettlementsQueryService
{
    Task<IReadOnlyList<SettlementListItem>> ListActiveAsync(CancellationToken cancellationToken = default);
}

public sealed record SettlementListItem(int Id, string Name, string? Municipality);

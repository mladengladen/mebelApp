namespace Mebel.Application.Features.Settlements;

public sealed record AdminSettlementDto(
    int Id,
    string Name,
    string? Municipality,
    bool IsActive,
    decimal? DeliveryFee);

public sealed class UpdateAdminSettlementRequest
{
    public bool IsActive { get; set; } = true;
    /// <summary>Null or empty = use global Settings DeliveryFee.</summary>
    public string? DeliveryFee { get; set; }
}

public interface IAdminSettlementService
{
    Task<IReadOnlyList<AdminSettlementDto>> ListAsync(CancellationToken cancellationToken = default);

    Task<AdminSettlementDto> UpdateAsync(
        int id,
        UpdateAdminSettlementRequest request,
        CancellationToken cancellationToken = default);
}

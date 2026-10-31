namespace Mebel.Application.Features.Settlements;

public sealed record AdminSettlementDto(
    int Id,
    string Name,
    string? Municipality,
    bool IsActive,
    decimal? DeliveryFee);

public sealed record AdminSettlementListResponse(
    IReadOnlyList<AdminSettlementDto> Items,
    int AllCount,
    int ActiveCount,
    int InactiveCount);

public sealed class CreateAdminSettlementRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Municipality { get; set; }
    /// <summary>Null or empty = use global Settings DeliveryFee.</summary>
    public string? DeliveryFee { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class UpdateAdminSettlementRequest
{
    /// <summary>When set, renames the settlement (edit form).</summary>
    public string? Name { get; set; }
    public string? Municipality { get; set; }
    public bool IsActive { get; set; } = true;
    /// <summary>Null or empty = use global Settings DeliveryFee.</summary>
    public string? DeliveryFee { get; set; }
}

public interface IAdminSettlementService
{
    Task<AdminSettlementListResponse> ListAsync(
        string? search = null,
        bool? isActive = null,
        CancellationToken cancellationToken = default);

    Task<AdminSettlementDto> CreateAsync(
        CreateAdminSettlementRequest request,
        CancellationToken cancellationToken = default);

    Task<AdminSettlementDto> UpdateAsync(
        int id,
        UpdateAdminSettlementRequest request,
        CancellationToken cancellationToken = default);
}

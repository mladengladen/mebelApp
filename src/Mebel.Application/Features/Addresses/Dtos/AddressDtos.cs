namespace Mebel.Application.Features.Addresses.Dtos;

public sealed record AddressResponse(
    int Id,
    string? Label,
    string FirstName,
    string LastName,
    string Phone,
    string? AdditionalPhone,
    int SettlementId,
    string? SettlementName,
    string? Street,
    string? StreetNumber,
    string? BuildingNumber,
    string? BlockEntrance,
    string? Apartment,
    bool IsDefault);

public sealed class UpsertAddressRequest
{
    public string? Label { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? AdditionalPhone { get; set; }
    public int SettlementId { get; set; }
    public string? Street { get; set; }
    public string? StreetNumber { get; set; }
    public string? BuildingNumber { get; set; }
    public string? BlockEntrance { get; set; }
    public string? Apartment { get; set; }
    public bool IsDefault { get; set; }
}

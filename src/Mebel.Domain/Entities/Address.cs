namespace Mebel.Domain.Entities;

public class Address
{
    public int Id { get; set; }
    public int UserId { get; set; }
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

    public User User { get; set; } = null!;
    public Settlement Settlement { get; set; } = null!;
}

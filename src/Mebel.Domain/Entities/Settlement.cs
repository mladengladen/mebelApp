namespace Mebel.Domain.Entities;

public class Settlement
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Municipality { get; set; }
    public bool IsActive { get; set; } = true;
    /// <summary>Optional per-settlement delivery fee (MKD). Null = use global Settings DeliveryFee.</summary>
    public decimal? DeliveryFee { get; set; }
}

namespace Mebel.Domain.Entities;

/// <summary>Material of the fabric upholstery (e.g. polyester type), used in the variant combination.</summary>
public class FabricMaterial
{
    public int Id { get; set; }
    public string NameMk { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

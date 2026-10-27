namespace Mebel.Domain.Entities;

/// <summary>Structure/material of a piece of furniture (e.g. metal chair, wooden table).</summary>
public class Material
{
    public int Id { get; set; }
    public string NameMk { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

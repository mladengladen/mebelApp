namespace Mebel.Domain.Entities;

public class Color
{
    public int Id { get; set; }
    public string NameMk { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public string? HexCode { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

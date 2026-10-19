namespace Mebel.Domain.Entities;

public class Size
{
    public int Id { get; set; }
    public string NameMk { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

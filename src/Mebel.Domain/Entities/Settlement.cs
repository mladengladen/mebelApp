namespace Mebel.Domain.Entities;

public class Settlement
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Municipality { get; set; }
    public bool IsActive { get; set; } = true;
}

namespace Mebel.Domain.Entities;

public class ArticleVariant
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public string Sku { get; set; } = string.Empty;
    public int? SizeId { get; set; }
    public int? ColorId { get; set; }
    public int? AngleId { get; set; }
    public decimal Price { get; set; }
    public int Stock { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsDeleted { get; set; }
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public Article Article { get; set; } = null!;
    public Size? Size { get; set; }
    public Color? Color { get; set; }
    public Angle? Angle { get; set; }
}

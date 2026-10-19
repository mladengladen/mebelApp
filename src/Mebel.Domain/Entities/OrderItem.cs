namespace Mebel.Domain.Entities;

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int VariantId { get; set; }
    public string ArticleName { get; set; } = string.Empty;
    public string? ArticleNameEn { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string? SizeMk { get; set; }
    public string? SizeEn { get; set; }
    public string? ColorMk { get; set; }
    public string? ColorEn { get; set; }
    public string? AngleMk { get; set; }
    public string? AngleEn { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal FinalUnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal LineTotal { get; set; }
    public int? PromotionId { get; set; }

    public Order Order { get; set; } = null!;
    public ArticleVariant Variant { get; set; } = null!;
    public Promotion? Promotion { get; set; }
}

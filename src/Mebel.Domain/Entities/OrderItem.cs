namespace Mebel.Domain.Entities;

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int VariantId { get; set; }
    public string ArticleName { get; set; } = string.Empty;
    public string? ArticleNameEn { get; set; }
    public string Sku { get; set; } = string.Empty;
    /// <summary>Snapshot of the variant dimensions, e.g. "200 x 90 x 80 cm".</summary>
    public string? Dimensions { get; set; }
    public string? ColorMk { get; set; }
    public string? ColorEn { get; set; }
    public string? FabricMk { get; set; }
    public string? FabricEn { get; set; }
    public string? MaterialMk { get; set; }
    public string? MaterialEn { get; set; }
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

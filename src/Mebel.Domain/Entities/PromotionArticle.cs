using Mebel.Domain.Enums;

namespace Mebel.Domain.Entities;

public class PromotionArticle
{
    public int PromotionId { get; set; }
    public int ArticleId { get; set; }

    /// <summary>Per-article discount type within this promotion.</summary>
    public DiscountType DiscountType { get; set; }

    /// <summary>Per-article discount value (percent, amount off, or fixed price).</summary>
    public decimal Value { get; set; }

    public Promotion Promotion { get; set; } = null!;
    public Article Article { get; set; } = null!;
}

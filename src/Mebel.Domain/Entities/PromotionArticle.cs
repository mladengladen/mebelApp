namespace Mebel.Domain.Entities;

public class PromotionArticle
{
    public int PromotionId { get; set; }
    public int ArticleId { get; set; }

    public Promotion Promotion { get; set; } = null!;
    public Article Article { get; set; } = null!;
}

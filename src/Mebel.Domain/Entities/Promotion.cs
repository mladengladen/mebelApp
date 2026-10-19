using Mebel.Domain.Enums;

namespace Mebel.Domain.Entities;

public class Promotion
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public bool ShowAsBanner { get; set; }
    public string? ImgPath { get; set; }
    public DiscountType DiscountType { get; set; }
    public decimal Value { get; set; }
    public PromotionStatus Status { get; set; } = PromotionStatus.Draft;
    public bool IsLimited { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public ICollection<PromotionArticle> PromotionArticles { get; set; } = new List<PromotionArticle>();
}

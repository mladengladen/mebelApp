namespace Mebel.Domain.Entities;

public class Article
{
    public int Id { get; set; }
    public int CategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? DescriptionEn { get; set; }
    public string? ImgPath { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsDeleted { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public Category Category { get; set; } = null!;
    public ICollection<ArticleAttribute> Attributes { get; set; } = new List<ArticleAttribute>();
    public ICollection<ArticleVariant> Variants { get; set; } = new List<ArticleVariant>();
    public ICollection<PromotionArticle> PromotionArticles { get; set; } = new List<PromotionArticle>();
}

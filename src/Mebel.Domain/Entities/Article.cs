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

    /// <summary>Default dimensions in centimetres; variants may override them.</summary>
    public decimal? Width { get; set; }
    public decimal? Height { get; set; }
    public decimal? Depth { get; set; }

    /// <summary>Default (base) price; variants may override it with CustomPrice.</summary>
    public decimal Price { get; set; }

    /// <summary>Derived: default variant's image, else first gallery image. Kept for compatibility.</summary>
    public string? ImgPath { get; set; }
    public bool IsActive { get; set; } = true;
    public bool IsDeleted { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public Category Category { get; set; } = null!;
    public ICollection<ArticleAttribute> Attributes { get; set; } = new List<ArticleAttribute>();
    public ICollection<ArticleVariant> Variants { get; set; } = new List<ArticleVariant>();
    public ICollection<ArticleImage> Images { get; set; } = new List<ArticleImage>();
    /// <summary>Structure materials of the furniture (article-level only; not part of the variant combo).</summary>
    public ICollection<ArticleMaterial> Materials { get; set; } = new List<ArticleMaterial>();
    /// <summary>Fabric-material options offered for variants.</summary>
    public ICollection<ArticleFabricMaterial> FabricMaterials { get; set; } = new List<ArticleFabricMaterial>();
    public ICollection<ArticleFabric> Fabrics { get; set; } = new List<ArticleFabric>();
    public ICollection<ArticleColor> Colors { get; set; } = new List<ArticleColor>();

    public ICollection<PromotionArticle> PromotionArticles { get; set; } = new List<PromotionArticle>();
}

namespace Mebel.Domain.Entities;

/// <summary>A structure material of an article (article-level only; not part of the variant combo).</summary>
public class ArticleMaterial
{
    public int ArticleId { get; set; }
    public int MaterialId { get; set; }

    public Article Article { get; set; } = null!;
    public Material Material { get; set; } = null!;
}

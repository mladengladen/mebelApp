namespace Mebel.Domain.Entities;

/// <summary>A fabric option offered for an article (optional; variants may only use the article's fabrics).</summary>
public class ArticleFabric
{
    public int ArticleId { get; set; }
    public int FabricId { get; set; }

    public Article Article { get; set; } = null!;
    public Fabric Fabric { get; set; } = null!;
}

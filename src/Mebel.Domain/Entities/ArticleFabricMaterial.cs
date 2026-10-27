namespace Mebel.Domain.Entities;

/// <summary>A fabric-material option offered for an article (variants may only use the article's fabric materials).</summary>
public class ArticleFabricMaterial
{
    public int ArticleId { get; set; }
    public int FabricMaterialId { get; set; }

    public Article Article { get; set; } = null!;
    public FabricMaterial FabricMaterial { get; set; } = null!;
}

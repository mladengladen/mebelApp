namespace Mebel.Domain.Entities;

/// <summary>A colour option offered for an article (variants may only use the article's colours).</summary>
public class ArticleColor
{
    public int ArticleId { get; set; }
    public int ColorId { get; set; }

    public Article Article { get; set; } = null!;
    public Color Color { get; set; } = null!;
}

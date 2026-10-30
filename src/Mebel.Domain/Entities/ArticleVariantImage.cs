namespace Mebel.Domain.Entities;

/// <summary>
/// Ordered link between a variant and an article gallery image.
/// </summary>
public class ArticleVariantImage
{
    public int VariantId { get; set; }
    public int ImageId { get; set; }
    public int SortOrder { get; set; }

    public ArticleVariant Variant { get; set; } = null!;
    public ArticleImage Image { get; set; } = null!;
}

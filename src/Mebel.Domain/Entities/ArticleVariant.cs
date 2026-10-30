namespace Mebel.Domain.Entities;

/// <summary>
/// A purchasable combination of (fabric material, fabric, colour) of an article. Any of the three may be null
/// ("not applicable"). The combination is unique per article among non-deleted variants (NULLs are equal).
/// Price and dimensions fall back to the article defaults unless a custom value is set.
/// Structure materials live on the article only, not on variants.
/// </summary>
public class ArticleVariant
{
    public int Id { get; set; }
    public int ArticleId { get; set; }

    /// <summary>Optional admin-facing/display label for the variant.</summary>
    public string? Name { get; set; }

    /// <summary>Effective SKU: <see cref="CustomSku"/> when provided, otherwise auto-generated.</summary>
    public string Sku { get; set; } = string.Empty;

    /// <summary>Optional admin-provided SKU. When null the SKU is auto-generated.</summary>
    public string? CustomSku { get; set; }

    public int? FabricMaterialId { get; set; }
    public int? FabricId { get; set; }
    public int? ColorId { get; set; }

    /// <summary>Overrides <see cref="Article.Price"/> when set.</summary>
    public decimal? CustomPrice { get; set; }

    /// <summary>Overrides of the article default dimensions in centimetres (null = use article default).</summary>
    public decimal? CustomWidth { get; set; }
    public decimal? CustomHeight { get; set; }
    public decimal? CustomDepth { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>Exactly one non-deleted variant per article is the default (enforced in the admin service).</summary>
    public bool IsDefault { get; set; }

    /// <summary>
    /// Primary gallery image for this variant (first of <see cref="VariantImages"/>).
    /// Kept for catalog/default-image compatibility; prefer <see cref="VariantImages"/> for multi-image.
    /// </summary>
    public int? ImageId { get; set; }

    public bool IsDeleted { get; set; }
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public Article Article { get; set; } = null!;
    public FabricMaterial? FabricMaterial { get; set; }
    public Fabric? Fabric { get; set; }
    public Color? Color { get; set; }
    public ArticleImage? Image { get; set; }
    public ICollection<ArticleVariantImage> VariantImages { get; set; } = new List<ArticleVariantImage>();
}

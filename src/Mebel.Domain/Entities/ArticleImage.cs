namespace Mebel.Domain.Entities;

public class ArticleImage
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public int SortOrder { get; set; }

    /// <summary>Base path without extension (e.g. articles/gallery/abc); versions are {base}-thumb/-card/-full.webp.</summary>
    public string ImgPath { get; set; } = string.Empty;

    /// <summary>Optional background colour (hex) used to letterbox the image on cards.</summary>
    public string? FillColor { get; set; }

    public DateTime CreatedAt { get; set; }

    public Article Article { get; set; } = null!;
}

namespace Mebel.Domain.Entities;

public class ArticleAttribute
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    /// <summary>Specification label (Macedonian).</summary>
    public string Key { get; set; } = string.Empty;
    /// <summary>Specification label (English).</summary>
    public string? KeyEn { get; set; }
    /// <summary>Specification value (Macedonian).</summary>
    public string Value { get; set; } = string.Empty;
    /// <summary>Specification value (English).</summary>
    public string? ValueEn { get; set; }

    public Article Article { get; set; } = null!;
}

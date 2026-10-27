namespace Mebel.Domain.Entities;

public class ArticleAttribute
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;

    public Article Article { get; set; } = null!;
}

namespace Mebel.Application.Common.Options;

public sealed class PagingOptions
{
    public const string SectionName = "Paging";

    public int MaxPageSize { get; set; } = 100;
    public int DefaultPageSize { get; set; } = 24;
}

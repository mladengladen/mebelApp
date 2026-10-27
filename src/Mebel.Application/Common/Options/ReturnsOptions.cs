namespace Mebel.Application.Common.Options;

public sealed class ReturnsOptions
{
    public const string SectionName = "Returns";

    /// <summary>Max length for return reason text (must stay ≤ DB NVARCHAR(2000)).</summary>
    public int ReasonMaxLength { get; set; } = 2000;
}

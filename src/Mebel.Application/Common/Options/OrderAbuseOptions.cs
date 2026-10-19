namespace Mebel.Application.Common.Options;

public sealed class OrderAbuseOptions
{
    public const string SectionName = "OrderAbuse";

    public int MaxQuantityPerLine { get; set; } = 20;
    public int MaxTotalQuantity { get; set; } = 50;
    public int MaxOpenInProcessOrders { get; set; } = 5;
    public int PerIpPerMinute { get; set; } = 10;
    public int PerGuestSessionPerMinute { get; set; } = 5;
}

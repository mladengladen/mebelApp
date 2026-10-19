namespace Mebel.Application.Common.Options;

public sealed class PaymentOptions
{
    public const string SectionName = "Payment";

    public bool MockPaymentPageEnabled { get; set; } = true;
}

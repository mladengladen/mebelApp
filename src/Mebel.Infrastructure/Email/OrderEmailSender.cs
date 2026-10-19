using System.Globalization;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Orders;

namespace Mebel.Infrastructure.Email;

public sealed class OrderEmailSender : IOrderEmailSender
{
    private readonly IEmailQueue _queue;

    public OrderEmailSender(IEmailQueue queue) => _queue = queue;

    public void SendOrderConfirmation(OrderSummaryDto order, string toEmail, string language)
    {
        var mk = language.StartsWith("mk", StringComparison.OrdinalIgnoreCase);
        var subject = mk ? $"Нарачка {order.OrderNumber}" : $"Order {order.OrderNumber}";
        var culture = mk ? new CultureInfo("mk-MK") : CultureInfo.GetCultureInfo("en-US");
        var lines = string.Join(
            "",
            order.Items.Select(i =>
                $"<li>{System.Net.WebUtility.HtmlEncode(i.ArticleName)} × {i.Quantity} — {i.LineTotal.ToString("N2", culture)} MKD</li>"));
        var body = mk
            ? $"<p>Ви благодариме за нарачката <strong>{order.OrderNumber}</strong>.</p><ul>{lines}</ul><p>Вкупно: {order.Total.ToString("N2", culture)} MKD</p>"
            : $"<p>Thank you for your order <strong>{order.OrderNumber}</strong>.</p><ul>{lines}</ul><p>Total: {order.Total.ToString("N2", culture)} MKD</p>";
        _queue.Enqueue(toEmail, subject, body);
    }
}

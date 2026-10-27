using System.Globalization;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Orders;
using Mebel.Domain.Enums;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Email;

public sealed class OrderEmailSender : IOrderEmailSender
{
    private readonly IEmailQueue _queue;
    private readonly AppOptions _app;

    public OrderEmailSender(IEmailQueue queue, IOptions<AppOptions> app)
    {
        _queue = queue;
        _app = app.Value;
    }

    public void SendOrderConfirmation(OrderSummaryDto order, string toEmail, string language)
    {
        var mk = IsMk(language);
        var culture = Culture(mk);
        var track = TrackingUrl(order.TrackingToken);
        var lines = ItemLines(order.Items, culture);
        var subject = mk ? $"Нарачка {order.OrderNumber}" : $"Order {order.OrderNumber}";
        var body = mk
            ? $"<p>Ви благодариме за нарачката <strong>{Html(order.OrderNumber)}</strong>.</p><ul>{lines}</ul><p>Вкупно: {order.Total.ToString("N2", culture)} MKD</p><p><a href=\"{Html(track)}\">Следете ја нарачката</a></p>"
            : $"<p>Thank you for your order <strong>{Html(order.OrderNumber)}</strong>.</p><ul>{lines}</ul><p>Total: {order.Total.ToString("N2", culture)} MKD</p><p><a href=\"{Html(track)}\">Track your order</a></p>";
        _queue.Enqueue(toEmail, subject, body);
    }

    public void SendOrderStatusChanged(OrderDetailDto order, string toEmail, string language)
    {
        var mk = IsMk(language);
        var culture = Culture(mk);
        var track = TrackingUrl(order.TrackingToken);
        var statusLabel = StatusLabel(order.Status, mk);
        var subject = mk
            ? $"Статус на нарачка {order.OrderNumber}: {statusLabel}"
            : $"Order {order.OrderNumber} status: {statusLabel}";
        var body = mk
            ? $"<p>Нарачката <strong>{Html(order.OrderNumber)}</strong> сега е: <strong>{Html(statusLabel)}</strong>.</p><p>Вкупно: {order.Total.ToString("N2", culture)} MKD</p><p><a href=\"{Html(track)}\">Детали за нарачката</a></p>"
            : $"<p>Your order <strong>{Html(order.OrderNumber)}</strong> is now: <strong>{Html(statusLabel)}</strong>.</p><p>Total: {order.Total.ToString("N2", culture)} MKD</p><p><a href=\"{Html(track)}\">Order details</a></p>";
        _queue.Enqueue(toEmail, subject, body);
    }

    private string TrackingUrl(Guid token)
        => $"{_app.FrontendBaseUrl.TrimEnd('/')}/orders/track/{token:D}";

    private static string ItemLines(IReadOnlyList<OrderItemSummaryDto> items, CultureInfo culture)
        => string.Join(
            "",
            items.Select(i =>
                $"<li>{Html(i.ArticleName)} × {i.Quantity} — {i.LineTotal.ToString("N2", culture)} MKD</li>"));

    private static string StatusLabel(OrderStatus status, bool mk) => (status, mk) switch
    {
        (OrderStatus.InProcess, true) => "Во процес",
        (OrderStatus.InProcess, false) => "In process",
        (OrderStatus.Processed, true) => "Во подготовка",
        (OrderStatus.Processed, false) => "Being prepared",
        (OrderStatus.Completed, true) => "Завршена",
        (OrderStatus.Completed, false) => "Completed",
        (OrderStatus.Canceled, true) => "Откажана",
        (OrderStatus.Canceled, false) => "Canceled",
        _ => status.ToString()
    };

    private static bool IsMk(string language)
        => language.StartsWith("mk", StringComparison.OrdinalIgnoreCase);

    private static CultureInfo Culture(bool mk)
        => mk ? new CultureInfo("mk-MK") : CultureInfo.GetCultureInfo("en-US");

    private static string Html(string value) => System.Net.WebUtility.HtmlEncode(value);
}

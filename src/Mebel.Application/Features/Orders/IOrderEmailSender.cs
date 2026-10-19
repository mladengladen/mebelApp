namespace Mebel.Application.Features.Orders;

public interface IOrderEmailSender
{
    void SendOrderConfirmation(OrderSummaryDto order, string toEmail, string language);

    void SendOrderStatusChanged(OrderDetailDto order, string toEmail, string language);
}

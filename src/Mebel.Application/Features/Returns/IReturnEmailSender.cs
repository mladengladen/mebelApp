namespace Mebel.Application.Features.Returns;

public interface IReturnEmailSender
{
    void SendStatusChanged(CustomerReturnRequestDto request, string toEmail, string language);
}

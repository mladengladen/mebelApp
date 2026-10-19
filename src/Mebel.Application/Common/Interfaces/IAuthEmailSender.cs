namespace Mebel.Application.Common.Interfaces;

public interface IAuthEmailSender
{
    void SendEmailVerification(string toEmail, string firstName, string rawToken, string language);
    void SendPasswordReset(string toEmail, string firstName, string rawToken, string language);
}

namespace Mebel.Application.Common.Interfaces;

public interface IEmailQueue
{
    void Enqueue(string to, string subject, string htmlBody);
}

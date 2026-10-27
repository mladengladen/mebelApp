using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Returns;
using Mebel.Domain.Enums;

namespace Mebel.Infrastructure.Email;

public sealed class ReturnEmailSender : IReturnEmailSender
{
    private readonly IEmailQueue _queue;

    public ReturnEmailSender(IEmailQueue queue) => _queue = queue;

    public void SendStatusChanged(CustomerReturnRequestDto request, string toEmail, string language)
    {
        var mk = language.StartsWith("mk", StringComparison.OrdinalIgnoreCase);
        var status = StatusLabel(request.Status, mk);
        var subject = mk
            ? $"Барање за враќање #{request.Id}: {status}"
            : $"Return request #{request.Id}: {status}";
        var note = string.IsNullOrWhiteSpace(request.AdminNote)
            ? ""
            : mk
                ? $"<p>Забелешка: {Html(request.AdminNote)}</p>"
                : $"<p>Note: {Html(request.AdminNote)}</p>";
        var body = mk
            ? $"<p>Вашето барање за враќање за нарачка <strong>{Html(request.OrderNumber)}</strong> ({Html(request.ArticleName)} × {request.Quantity}) сега е: <strong>{Html(status)}</strong>.</p>{note}"
            : $"<p>Your return request for order <strong>{Html(request.OrderNumber)}</strong> ({Html(request.ArticleName)} × {request.Quantity}) is now: <strong>{Html(status)}</strong>.</p>{note}";
        _queue.Enqueue(toEmail, subject, body);
    }

    private static string StatusLabel(ReturnRequestStatus status, bool mk) => (status, mk) switch
    {
        (ReturnRequestStatus.Pending, true) => "Во тек",
        (ReturnRequestStatus.Pending, false) => "Pending",
        (ReturnRequestStatus.Approved, true) => "Одобрено",
        (ReturnRequestStatus.Approved, false) => "Approved",
        (ReturnRequestStatus.Rejected, true) => "Одбиено",
        (ReturnRequestStatus.Rejected, false) => "Rejected",
        (ReturnRequestStatus.Completed, true) => "Завршено",
        (ReturnRequestStatus.Completed, false) => "Completed",
        _ => status.ToString()
    };

    private static string Html(string value) => System.Net.WebUtility.HtmlEncode(value);
}

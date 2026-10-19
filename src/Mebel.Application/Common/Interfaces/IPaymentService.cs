namespace Mebel.Application.Common.Interfaces;

public interface IPaymentService
{
    Task<PaymentCreateResult> CreatePaymentAsync(int orderId, CancellationToken cancellationToken = default);
    Task<PaymentStatusResult> GetStatusAsync(string paymentRef, CancellationToken cancellationToken = default);
}

public sealed record PaymentCreateResult(string ProviderRef, string RedirectUrl);
public sealed record PaymentStatusResult(string Status);

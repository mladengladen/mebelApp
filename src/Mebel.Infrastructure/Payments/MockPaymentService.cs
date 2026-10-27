using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Payments;

public sealed class MockPaymentService : IPaymentService
{
    private readonly AppOptions _app;
    private readonly PaymentOptions _payment;

    public MockPaymentService(IOptions<AppOptions> app, IOptions<PaymentOptions> payment)
    {
        _app = app.Value;
        _payment = payment.Value;
    }

    public Task<PaymentCreateResult> CreatePaymentAsync(int orderId, CancellationToken cancellationToken = default)
    {
        var providerRef = $"mock-{orderId}-{Guid.NewGuid():N}";
        var url = _payment.MockPaymentPageEnabled
            ? $"{_app.FrontendBaseUrl.TrimEnd('/')}/payments/mock?ref={providerRef}&orderId={orderId}"
            : string.Empty;
        return Task.FromResult(new PaymentCreateResult(providerRef, url));
    }

    public Task<PaymentStatusResult> GetStatusAsync(string paymentRef, CancellationToken cancellationToken = default)
        => Task.FromResult(new PaymentStatusResult("Pending"));
}

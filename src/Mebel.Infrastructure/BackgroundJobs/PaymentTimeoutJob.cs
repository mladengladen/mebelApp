using Mebel.Application.Features.Orders;
using Microsoft.Extensions.Logging;

namespace Mebel.Infrastructure.BackgroundJobs;

public sealed class PaymentTimeoutJob
{
    private readonly IPaymentCompletionService _payments;
    private readonly ILogger<PaymentTimeoutJob> _logger;

    public PaymentTimeoutJob(IPaymentCompletionService payments, ILogger<PaymentTimeoutJob> logger)
    {
        _payments = payments;
        _logger = logger;
    }

    public async Task ExecuteAsync(CancellationToken cancellationToken)
    {
        _logger.LogInformation("PaymentTimeoutJob starting");
        await _payments.CancelTimedOutPendingCardOrdersAsync(cancellationToken);
    }
}

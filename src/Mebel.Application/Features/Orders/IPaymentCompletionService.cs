namespace Mebel.Application.Features.Orders;

public interface IPaymentCompletionService
{
    Task<OrderSummaryDto> MarkPaidAsync(string providerRef, CancellationToken cancellationToken = default);
    Task<OrderSummaryDto> MarkFailedAsync(string providerRef, CancellationToken cancellationToken = default);
    Task CancelTimedOutPendingCardOrdersAsync(CancellationToken cancellationToken = default);
}

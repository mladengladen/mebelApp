using Mebel.Application.Common.Options;
using Mebel.Application.Features.Orders;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/payments")]
public sealed class PaymentsController : ControllerBase
{
    private readonly IPaymentCompletionService _payments;
    private readonly PaymentOptions _options;

    public PaymentsController(IPaymentCompletionService payments, IOptions<PaymentOptions> options)
    {
        _payments = payments;
        _options = options.Value;
    }

    [HttpPost("mock/pay")]
    [ProducesResponseType(typeof(OrderSummaryDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<OrderSummaryDto>> MockPay([FromBody] MockPaymentRequest request, CancellationToken cancellationToken)
    {
        if (!_options.MockPaymentPageEnabled)
        {
            return NotFound();
        }

        return Ok(await _payments.MarkPaidAsync(request.ProviderRef, cancellationToken));
    }

    [HttpPost("mock/fail")]
    [ProducesResponseType(typeof(OrderSummaryDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<OrderSummaryDto>> MockFail([FromBody] MockPaymentRequest request, CancellationToken cancellationToken)
    {
        if (!_options.MockPaymentPageEnabled)
        {
            return NotFound();
        }

        return Ok(await _payments.MarkFailedAsync(request.ProviderRef, cancellationToken));
    }
}

public sealed class MockPaymentRequest
{
    public string ProviderRef { get; set; } = string.Empty;
}

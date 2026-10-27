using FluentValidation;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Orders;
using Mebel.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class OrdersController : AdminApiControllerBase
{
    private readonly IAdminOrderService _orders;
    private readonly ICurrentUser _user;
    private readonly IValidator<AdminChangeOrderStatusRequest> _validator;

    public OrdersController(
        IAdminOrderService orders,
        ICurrentUser user,
        IValidator<AdminChangeOrderStatusRequest> validator)
    {
        _orders = orders;
        _user = user;
        _validator = validator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(AdminOrderListResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminOrderListResponse>> List(
        [FromQuery] OrderStatus? status,
        [FromQuery] PaymentStatus? paymentStatus,
        [FromQuery] DeliveryMethod? deliveryMethod,
        [FromQuery] DateOnly? fromDate,
        [FromQuery] DateOnly? toDate,
        [FromQuery] string? customer,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 24,
        CancellationToken cancellationToken = default)
    {
        var result = await _orders.ListAsync(
            new AdminOrderListQuery
            {
                Status = status,
                PaymentStatus = paymentStatus,
                DeliveryMethod = deliveryMethod,
                FromDate = fromDate,
                ToDate = toDate,
                Customer = customer,
                Page = page,
                PageSize = pageSize,
            },
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(AdminOrderDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AdminOrderDetailDto>> Get(int id, CancellationToken cancellationToken)
    {
        var detail = await _orders.GetAsync(id, cancellationToken);
        return detail is null ? NotFound() : Ok(detail);
    }

    [HttpPost("{id:int}/status")]
    [ProducesResponseType(typeof(AdminOrderDetailDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminOrderDetailDto>> ChangeStatus(
        int id,
        [FromBody] AdminChangeOrderStatusRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        if (_user.UserId is not int adminId)
        {
            return Unauthorized();
        }

        var detail = await _orders.ChangeStatusAsync(
            id,
            adminId,
            request.NewStatus,
            request.Note,
            cancellationToken);
        return Ok(detail);
    }
}

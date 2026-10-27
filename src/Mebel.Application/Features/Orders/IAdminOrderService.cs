using Mebel.Domain.Enums;

namespace Mebel.Application.Features.Orders;

public interface IAdminOrderService
{
    Task<AdminOrderListResponse> ListAsync(
        AdminOrderListQuery query,
        CancellationToken cancellationToken = default);

    Task<AdminOrderDetailDto?> GetAsync(int orderId, CancellationToken cancellationToken = default);

    Task<AdminOrderDetailDto> ChangeStatusAsync(
        int orderId,
        int adminUserId,
        OrderStatus newStatus,
        string? note,
        CancellationToken cancellationToken = default);
}

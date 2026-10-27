namespace Mebel.Application.Features.Returns;

public interface IAdminReturnService
{
    Task<AdminReturnListResponse> ListAsync(AdminReturnListQuery query, CancellationToken cancellationToken = default);
    Task<AdminReturnDetailDto> GetAsync(int id, CancellationToken cancellationToken = default);
    Task<AdminReturnDetailDto> UpdateStatusAsync(
        int id,
        int adminUserId,
        AdminUpdateReturnStatusRequest request,
        CancellationToken cancellationToken = default);
}

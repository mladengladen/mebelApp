namespace Mebel.Application.Features.Returns;

public interface IReturnRequestService
{
    Task<IReadOnlyList<EligibleReturnItemDto>> ListEligibleItemsAsync(
        int userId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<CustomerReturnRequestDto>> ListMineAsync(
        int userId,
        CancellationToken cancellationToken = default);

    Task<CustomerReturnRequestDto> CreateAsync(
        int userId,
        CreateReturnRequestBody request,
        Stream? image,
        string? imageFileName,
        CancellationToken cancellationToken = default);
}

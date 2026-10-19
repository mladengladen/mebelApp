namespace Mebel.Application.Features.Catalog.Admin;

public interface IAdminColorService
{
    Task<IReadOnlyList<AdminOptionDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminOptionDto> CreateAsync(UpsertAdminOptionRequest request, CancellationToken cancellationToken = default);
    Task<AdminOptionDto> UpdateAsync(int id, UpsertAdminOptionRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

public interface IAdminSizeService
{
    Task<IReadOnlyList<AdminOptionDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminOptionDto> CreateAsync(UpsertAdminOptionRequest request, CancellationToken cancellationToken = default);
    Task<AdminOptionDto> UpdateAsync(int id, UpsertAdminOptionRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

public interface IAdminAngleService
{
    Task<IReadOnlyList<AdminOptionDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminOptionDto> CreateAsync(UpsertAdminOptionRequest request, CancellationToken cancellationToken = default);
    Task<AdminOptionDto> UpdateAsync(int id, UpsertAdminOptionRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

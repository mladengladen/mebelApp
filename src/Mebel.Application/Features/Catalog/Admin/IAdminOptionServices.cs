namespace Mebel.Application.Features.Catalog.Admin;

public interface IAdminColorService
{
    Task<IReadOnlyList<AdminOptionDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminOptionDto> CreateAsync(UpsertAdminOptionRequest request, CancellationToken cancellationToken = default);
    Task<AdminOptionDto> UpdateAsync(int id, UpsertAdminOptionRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
}

public interface IAdminMaterialService
{
    Task<IReadOnlyList<AdminMaterialDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminMaterialDto> CreateAsync(UpsertAdminMaterialRequest request, CancellationToken cancellationToken = default);
    Task<AdminMaterialDto> UpdateAsync(int id, UpsertAdminMaterialRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
    Task<bool> NameExistsAsync(string nameMk, int? excludeId, CancellationToken cancellationToken = default);
}

public interface IAdminFabricMaterialService
{
    Task<IReadOnlyList<AdminFabricMaterialDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminFabricMaterialDto> CreateAsync(UpsertAdminFabricMaterialRequest request, CancellationToken cancellationToken = default);
    Task<AdminFabricMaterialDto> UpdateAsync(int id, UpsertAdminFabricMaterialRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
    Task<bool> NameExistsAsync(string nameMk, int? excludeId, CancellationToken cancellationToken = default);
}

public interface IAdminFabricService
{
    Task<IReadOnlyList<AdminFabricDto>> ListAsync(CancellationToken cancellationToken = default);
    Task<AdminFabricDto> CreateAsync(UpsertAdminFabricRequest request, CancellationToken cancellationToken = default);
    Task<AdminFabricDto> UpdateAsync(int id, UpsertAdminFabricRequest request, CancellationToken cancellationToken = default);
    Task DeleteAsync(int id, CancellationToken cancellationToken = default);
    Task<bool> NameExistsAsync(string nameMk, int? excludeId, CancellationToken cancellationToken = default);

    /// <summary>Validates and processes a swatch image without attaching it to a fabric yet.</summary>
    Task<StagedFabricImageDto> StageImageAsync(Stream image, string fileName, CancellationToken cancellationToken = default);

    /// <summary>Uploads and attaches (replaces) the swatch image of an existing fabric.</summary>
    Task<AdminFabricDto> SetImageAsync(int id, Stream image, string fileName, CancellationToken cancellationToken = default);

    Task<AdminFabricDto> RemoveImageAsync(int id, CancellationToken cancellationToken = default);
}

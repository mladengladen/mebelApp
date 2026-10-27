namespace Mebel.Application.Features.Catalog.Admin;

public sealed record AdminFabricMaterialDto(
    int Id,
    string NameMk,
    string? NameEn,
    int SortOrder,
    bool IsActive,
    bool InUse);

public sealed class UpsertAdminFabricMaterialRequest
{
    public string NameMk { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

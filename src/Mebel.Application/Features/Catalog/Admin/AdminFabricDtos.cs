using Mebel.Application.Features.Catalog.Dtos;

namespace Mebel.Application.Features.Catalog.Admin;

public sealed record AdminFabricDto(
    int Id,
    string NameMk,
    string? NameEn,
    string? HexCode,
    /// <summary>Relative storage path of the swatch (e.g. fabrics/fabric-3-abc.webp); null when there is no image.</summary>
    string? ImgPath,
    /// <summary>Public URL of the swatch (/media/...); null when there is no image.</summary>
    string? ImageUrl,
    int SortOrder,
    bool IsActive,
    bool InUse);

public sealed class UpsertAdminFabricRequest
{
    public string NameMk { get; set; } = string.Empty;
    public string? NameEn { get; set; }

    /// <summary>Optional #RRGGBB colour representing the fabric.</summary>
    public string? HexCode { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;

    /// <summary>Id from POST /api/admin/Fabrics/image/stage; attaches/replaces the swatch image.</summary>
    public Guid? ImageStagingId { get; set; }

    /// <summary>True removes the current swatch image (ignored when ImageStagingId is set).</summary>
    public bool RemoveImage { get; set; }
}

/// <summary>Result of a fabric swatch staging upload.</summary>
public sealed record StagedFabricImageDto(Guid StagingId, string Url);

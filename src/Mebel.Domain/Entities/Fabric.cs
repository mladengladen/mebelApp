namespace Mebel.Domain.Entities;

/// <summary>Upholstery fabric. Has an optional representative colour and an optional swatch image.</summary>
public class Fabric
{
    public int Id { get; set; }
    public string NameMk { get; set; } = string.Empty;
    public string? NameEn { get; set; }

    /// <summary>Optional #RRGGBB colour representing the fabric.</summary>
    public string? HexCode { get; set; }

    /// <summary>Relative storage path of the swatch WebP (e.g. fabrics/fabric-3-abc.webp); served under /media/.</summary>
    public string? ImgPath { get; set; }

    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

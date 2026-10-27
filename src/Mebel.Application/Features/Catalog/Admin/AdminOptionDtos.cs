namespace Mebel.Application.Features.Catalog.Admin;

public sealed record AdminOptionDto(
    int Id,
    string NameMk,
    string? NameEn,
    string? HexCode,
    int SortOrder,
    bool IsActive,
    bool InUse);

public sealed class UpsertAdminOptionRequest
{
    public string NameMk { get; set; } = string.Empty;
    public string? NameEn { get; set; }
    public string? HexCode { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class TranslateRequest
{
    public string Text { get; set; } = string.Empty;
}

public sealed record TranslateResponse(string? TranslatedText, bool Available);

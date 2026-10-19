namespace Mebel.Application.Common.Options;

public sealed class CacheOptions
{
    public const string SectionName = "Cache";

    public int CategoriesMinutes { get; set; } = 30;
    public int ColorsMinutes { get; set; } = 60;
    public int SizesMinutes { get; set; } = 60;
    public int AnglesMinutes { get; set; } = 60;
    public int SettlementsMinutes { get; set; } = 60;
    public int PublicSettingsMinutes { get; set; } = 5;
}

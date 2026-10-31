namespace Mebel.Application.Common.Options;

public sealed class SeedOptions
{
    public const string SectionName = "Seed";

    public string AdminEmail { get; set; } = "admin@mebel.local";
    public string AdminPassword { get; set; } = string.Empty;

    /// <summary>When true, seeds a full bilingual demo catalog (categories, options, articles, variants).</summary>
    public bool DemoCatalog { get; set; }

    /// <summary>Folder of JPG/PNG/WebP furniture photos used by the demo catalog seeder.</summary>
    public string DemoImagesPath { get; set; } = @"C:\Users\marko\Desktop\sliki";
}

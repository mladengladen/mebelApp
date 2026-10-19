namespace Mebel.Application.Common.Options;

public sealed class SeedOptions
{
    public const string SectionName = "Seed";

    public string AdminEmail { get; set; } = "admin@mebel.local";
    public string AdminPassword { get; set; } = string.Empty;
}

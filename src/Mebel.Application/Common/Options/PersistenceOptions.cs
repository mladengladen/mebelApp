namespace Mebel.Application.Common.Options;

/// <summary>
/// Dev toggle to run without SQL Server. Set <see cref="SkipDatabase"/> back to false
/// (and restore a real connection string) when reconnecting to SQL.
/// </summary>
public sealed class PersistenceOptions
{
    public const string SectionName = "Persistence";

    /// <summary>
    /// When true: EF uses in-memory DB, Hangfire is disabled, migrate/seed are skipped.
    /// </summary>
    public bool SkipDatabase { get; set; }
}

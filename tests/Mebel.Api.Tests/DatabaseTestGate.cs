namespace Mebel.Api.Tests;

/// <summary>
/// Integration tests that need SQL Server should use <see cref="DatabaseFactAttribute"/>
/// so CI (and local runs without a DB) stay green. No containerized database.
/// Configure via env <c>ConnectionStrings__DefaultConnection</c> or <c>MEBEL_CONNECTION_STRING</c>.
/// </summary>
public static class DatabaseTestGate
{
    public static string? GetConnectionString()
    {
        return Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
            ?? Environment.GetEnvironmentVariable("MEBEL_CONNECTION_STRING");
    }

    public static bool HasConnectionString =>
        !string.IsNullOrWhiteSpace(GetConnectionString());
}

/// <summary>Like <see cref="Xunit.FactAttribute"/>, but skipped unless a SQL connection string is configured.</summary>
public sealed class DatabaseFactAttribute : Xunit.FactAttribute
{
    public DatabaseFactAttribute()
    {
        if (!DatabaseTestGate.HasConnectionString)
        {
            Skip =
                "Set ConnectionStrings__DefaultConnection (or MEBEL_CONNECTION_STRING) to run against your SQL Server.";
        }
    }
}

using Xunit;

namespace Mebel.Api.Tests;

public sealed class SmokeTests
{
    [Fact]
    public void Placeholder_Passes()
    {
        Assert.True(true);
    }

    /// <summary>Documents the DB gate: skipped in CI until a connection string is provided.</summary>
    [DatabaseFact]
    public void DatabaseGate_WhenConfigured_SeesConnectionString()
    {
        Assert.False(string.IsNullOrWhiteSpace(DatabaseTestGate.GetConnectionString()));
    }
}

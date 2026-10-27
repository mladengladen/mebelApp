using Mebel.Application.Common.Helpers;
using Xunit;

namespace Mebel.Application.Tests;

public sealed class EmailNormalizerTests
{
    [Theory]
    [InlineData("A@X.com", "a@x.com")]
    [InlineData("  B@Y.COM  ", "b@y.com")]
    public void Normalize_Trims_And_Lowercases(string input, string expected)
    {
        Assert.Equal(expected, EmailNormalizer.Normalize(input));
    }
}

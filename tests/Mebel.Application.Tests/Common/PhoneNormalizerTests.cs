using Mebel.Application.Common.Helpers;
using Xunit;

namespace Mebel.Application.Tests.Common;

public sealed class PhoneNormalizerTests
{
    [Theory]
    [InlineData("070123456", "+38970123456")]
    [InlineData("+38970123456", "+38970123456")]
    [InlineData("38970123456", "+38970123456")]
    public void Normalize_MkNationalAndInternational(string input, string expected)
    {
        Assert.Equal(expected, PhoneNormalizer.Normalize(input));
    }

    [Fact]
    public void IsValidInternational_RejectsShort()
    {
        Assert.False(PhoneNormalizer.IsValidInternational("+3891"));
        Assert.True(PhoneNormalizer.IsValidInternational("+38970123456"));
    }
}

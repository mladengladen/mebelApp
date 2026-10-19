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

    [Theory]
    [InlineData("641234567", "+381", "+381641234567")]
    [InlineData("+4915123456789", "+49", "+4915123456789")]
    [InlineData("015123456789", "+49", "+4915123456789")]
    public void Normalize_OtherCountryPrefixes(string input, string prefix, string expected)
    {
        Assert.Equal(expected, PhoneNormalizer.Normalize(input, prefix));
    }

    [Fact]
    public void IsValidInternational_RejectsShort()
    {
        Assert.False(PhoneNormalizer.IsValidInternational("+3891"));
        Assert.True(PhoneNormalizer.IsValidInternational("+38970123456"));
        Assert.True(PhoneNormalizer.IsValidInternational("+4915123456789"));
    }
}

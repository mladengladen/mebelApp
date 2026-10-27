using NetArchTest.Rules;
using Xunit;

namespace Mebel.ArchitectureTests;

public sealed class LayerDependencyTests
{
    private static readonly System.Reflection.Assembly Domain = typeof(Mebel.Domain.Entities.User).Assembly;
    private static readonly System.Reflection.Assembly Application = typeof(Mebel.Application.DependencyInjection.ServiceCollectionExtensions).Assembly;
    private static readonly System.Reflection.Assembly Infrastructure = typeof(Mebel.Infrastructure.Persistence.AppDbContext).Assembly;
    private static readonly System.Reflection.Assembly Api = typeof(Mebel.Api.Middleware.CorrelationIdMiddleware).Assembly;

    [Fact]
    public void Domain_Should_Not_Reference_Other_Layers()
    {
        var result = Types.InAssembly(Domain)
            .ShouldNot()
            .HaveDependencyOnAny("Mebel.Application", "Mebel.Infrastructure", "Mebel.Api")
            .GetResult();

        Assert.True(result.IsSuccessful, Format(result));
    }

    [Fact]
    public void Application_Should_Not_Reference_Infrastructure_Or_Api()
    {
        var result = Types.InAssembly(Application)
            .ShouldNot()
            .HaveDependencyOnAny("Mebel.Infrastructure", "Mebel.Api")
            .GetResult();

        Assert.True(result.IsSuccessful, Format(result));
    }

    [Fact]
    public void Controllers_Should_Not_Reference_Infrastructure_Or_EfCore()
    {
        var result = Types.InAssembly(Api)
            .That()
            .ResideInNamespaceContaining("Controllers")
            .ShouldNot()
            .HaveDependencyOnAny(
                "Mebel.Infrastructure",
                "Microsoft.EntityFrameworkCore",
                "Microsoft.Data.SqlClient")
            .GetResult();

        Assert.True(result.IsSuccessful, Format(result));
    }

    [Fact]
    public void Infrastructure_Should_Not_Reference_Api()
    {
        var result = Types.InAssembly(Infrastructure)
            .ShouldNot()
            .HaveDependencyOn("Mebel.Api")
            .GetResult();

        Assert.True(result.IsSuccessful, Format(result));
    }

    private static string Format(TestResult result)
        => result.FailingTypes is null
            ? "Architecture rule failed."
            : "Violations: " + string.Join(", ", result.FailingTypes.Select(t => t.FullName));
}

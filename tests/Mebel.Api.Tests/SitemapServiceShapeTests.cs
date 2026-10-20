using Mebel.Application.Common.Options;
using Mebel.Domain.Entities;
using Mebel.Infrastructure.Persistence;
using Mebel.Infrastructure.Persistence.Services.Seo;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Xunit;

namespace Mebel.Api.Tests;

public sealed class SitemapServiceShapeTests
{
    [Fact]
    public async Task Sitemap_IncludesHomeArticlesLegalAndActiveProducts()
    {
        var dbName = Guid.NewGuid().ToString("N");
        await using (var seed = CreateDb(dbName))
        {
            seed.Categories.Add(new Category
            {
                Id = 1,
                Name = "Sofas",
                Slug = "sofas",
                IsActive = true,
                SortOrder = 0,
            });
            seed.Articles.Add(new Article
            {
                Id = 1,
                CategoryId = 1,
                Name = "Corner Sofa",
                Slug = "corner-sofa",
                IsActive = true,
                IsDeleted = false,
                CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            });
            seed.Articles.Add(new Article
            {
                Id = 2,
                CategoryId = 1,
                Name = "Deleted",
                Slug = "gone",
                IsActive = true,
                IsDeleted = true,
                CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc),
            });
            await seed.SaveChangesAsync();
        }

        await using var db = CreateDb(dbName);
        var sut = new SitemapService(
            db,
            Options.Create(new AppOptions { FrontendBaseUrl = "https://shop.example" }));

        var xml = await sut.BuildSitemapXmlAsync();
        Assert.Contains("https://shop.example/</loc>", xml);
        Assert.Contains("https://shop.example/articles</loc>", xml);
        Assert.Contains("https://shop.example/legal/terms</loc>", xml);
        Assert.Contains("https://shop.example/articles/corner-sofa</loc>", xml);
        Assert.DoesNotContain("gone", xml);
    }

    [Fact]
    public void Robots_DisallowsAdminApiHangfireAndPointsToSitemap()
    {
        using var db = CreateDb(Guid.NewGuid().ToString("N"));
        var sut = new SitemapService(
            db,
            Options.Create(new AppOptions { FrontendBaseUrl = "https://shop.example" }));
        var robots = sut.BuildRobotsTxt();
        Assert.Contains("Disallow: /admin", robots);
        Assert.Contains("Disallow: /api", robots);
        Assert.Contains("Disallow: /hangfire", robots);
        Assert.Contains("Sitemap: https://shop.example/sitemap.xml", robots);
    }

    private static AppDbContext CreateDb(string name)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(name)
            .UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking)
            .Options;
        return new AppDbContext(options);
    }
}

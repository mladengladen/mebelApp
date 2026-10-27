using System.Globalization;
using System.Text;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Seo;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Persistence.Services.Seo;

public sealed class SitemapService : ISitemapService
{
    private static readonly string[] LegalPaths =
    [
        "/legal/privacy",
        "/legal/cookies",
        "/legal/terms",
        "/legal/returns",
    ];

    private readonly AppDbContext _db;
    private readonly AppOptions _app;

    public SitemapService(AppDbContext db, IOptions<AppOptions> app)
    {
        _db = db;
        _app = app.Value;
    }

    public async Task<string> BuildSitemapXmlAsync(CancellationToken cancellationToken = default)
    {
        var baseUrl = _app.FrontendBaseUrl.TrimEnd('/');
        var sb = new StringBuilder();
        sb.AppendLine("""<?xml version="1.0" encoding="UTF-8"?>""");
        sb.AppendLine("""<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">""");

        AppendUrl(sb, $"{baseUrl}/", priority: "1.0", changefreq: "daily");
        AppendUrl(sb, $"{baseUrl}/articles", priority: "0.9", changefreq: "daily");

        foreach (var path in LegalPaths)
        {
            AppendUrl(sb, $"{baseUrl}{path}", priority: "0.3", changefreq: "yearly");
        }

        var categories = await _db.Categories.AsNoTracking()
            .Where(c => c.IsActive)
            .Select(c => c.Slug)
            .ToListAsync(cancellationToken);
        foreach (var slug in categories.Where(s => !string.IsNullOrWhiteSpace(s)))
        {
            AppendUrl(sb, $"{baseUrl}/articles?category={Uri.EscapeDataString(slug)}", priority: "0.7", changefreq: "weekly");
        }

        var articles = await _db.Articles.AsNoTracking()
            .Where(a => a.IsActive && !a.IsDeleted)
            .Select(a => new { a.Slug, a.UpdatedAt, a.CreatedAt })
            .ToListAsync(cancellationToken);
        foreach (var a in articles)
        {
            var lastmod = (a.UpdatedAt ?? a.CreatedAt).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            AppendUrl(sb, $"{baseUrl}/articles/{Uri.EscapeDataString(a.Slug)}", priority: "0.8", changefreq: "weekly", lastmod);
        }

        sb.AppendLine("</urlset>");
        return sb.ToString();
    }

    public string BuildRobotsTxt()
    {
        var baseUrl = _app.FrontendBaseUrl.TrimEnd('/');
        return $"""
            User-agent: *
            Allow: /
            Disallow: /admin
            Disallow: /admin/
            Disallow: /api
            Disallow: /api/
            Disallow: /hangfire
            Disallow: /hangfire/
            Disallow: /checkout
            Disallow: /checkout/
            Disallow: /profile
            Disallow: /profile/
            Disallow: /orders/track
            Disallow: /orders/track/

            Sitemap: {baseUrl}/sitemap.xml
            """.ReplaceLineEndings("\n");
    }

    private static void AppendUrl(
        StringBuilder sb,
        string loc,
        string priority,
        string changefreq,
        string? lastmod = null)
    {
        sb.AppendLine("  <url>");
        sb.Append("    <loc>").Append(System.Security.SecurityElement.Escape(loc)).AppendLine("</loc>");
        if (!string.IsNullOrEmpty(lastmod))
        {
            sb.Append("    <lastmod>").Append(lastmod).AppendLine("</lastmod>");
        }

        sb.Append("    <changefreq>").Append(changefreq).AppendLine("</changefreq>");
        sb.Append("    <priority>").Append(priority).AppendLine("</priority>");
        sb.AppendLine("  </url>");
    }
}

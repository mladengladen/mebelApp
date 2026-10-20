namespace Mebel.Application.Features.Seo;

public interface ISitemapService
{
    Task<string> BuildSitemapXmlAsync(CancellationToken cancellationToken = default);

    string BuildRobotsTxt();
}

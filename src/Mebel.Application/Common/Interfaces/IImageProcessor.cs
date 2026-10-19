namespace Mebel.Application.Common.Interfaces;

/// <summary>Reserved for Catalog phase; generates WebP thumbnail/card/full versions.</summary>
public interface IImageProcessor
{
    Task ProcessArticleImageAsync(Stream source, string basePathWithoutExtension, CancellationToken cancellationToken = default);
}

using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Storage;

public sealed class LocalFileStorage : IFileStorage
{
    private readonly string _root;

    public LocalFileStorage(IOptions<FileStorageOptions> options)
    {
        _root = Path.GetFullPath(options.Value.RootPath);
        Directory.CreateDirectory(_root);
    }

    public async Task<string> SaveAsync(Stream content, string relativePath, CancellationToken cancellationToken = default)
    {
        var full = GetFullPath(relativePath);
        Directory.CreateDirectory(Path.GetDirectoryName(full)!);
        await using var fs = File.Create(full);
        await content.CopyToAsync(fs, cancellationToken);
        return relativePath.Replace('\\', '/');
    }

    public Task DeleteAsync(string relativePath, CancellationToken cancellationToken = default)
    {
        var full = GetFullPath(relativePath);
        if (File.Exists(full))
        {
            File.Delete(full);
        }

        return Task.CompletedTask;
    }

    public bool Exists(string relativePath) => File.Exists(GetFullPath(relativePath));

    private string GetFullPath(string relativePath)
    {
        var combined = Path.GetFullPath(Path.Combine(_root, relativePath));
        if (!combined.StartsWith(_root, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Invalid storage path.");
        }

        return combined;
    }
}

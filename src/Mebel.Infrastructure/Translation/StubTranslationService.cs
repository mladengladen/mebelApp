using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Translation;

public sealed class StubTranslationService : ITranslationService
{
    private readonly TranslatorOptions _options;
    private readonly ILogger<StubTranslationService> _logger;

    public StubTranslationService(IOptions<TranslatorOptions> options, ILogger<StubTranslationService> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    public Task<string?> TranslateMkToEnAsync(string text, CancellationToken cancellationToken = default)
    {
        if (!_options.Enabled)
        {
            return Task.FromResult<string?>(null);
        }

        _logger.LogInformation("Translator stub: Azure call deferred; returning null for Phase 1.");
        return Task.FromResult<string?>(null);
    }
}

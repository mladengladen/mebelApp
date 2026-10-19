using System.Net.Http.Json;
using System.Text.Json.Serialization;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Common.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Mebel.Infrastructure.Translation;

/// <summary>
/// Azure Translator (mk→en). Returns null when disabled, missing key, or the call fails (fail soft).
/// </summary>
public sealed class AzureTranslationService : ITranslationService
{
    private readonly HttpClient _http;
    private readonly TranslatorOptions _options;
    private readonly ILogger<AzureTranslationService> _logger;

    public AzureTranslationService(
        HttpClient http,
        IOptions<TranslatorOptions> options,
        ILogger<AzureTranslationService> logger)
    {
        _http = http;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<string?> TranslateMkToEnAsync(string text, CancellationToken cancellationToken = default)
    {
        if (!_options.Enabled
            || string.IsNullOrWhiteSpace(_options.Key)
            || string.IsNullOrWhiteSpace(_options.Endpoint)
            || string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        try
        {
            var endpoint = _options.Endpoint.TrimEnd('/');
            var url = $"{endpoint}/translate?api-version=3.0&from=mk&to=en";
            using var request = new HttpRequestMessage(HttpMethod.Post, url);
            request.Headers.Add("Ocp-Apim-Subscription-Key", _options.Key);
            if (!string.IsNullOrWhiteSpace(_options.Region))
            {
                request.Headers.Add("Ocp-Apim-Subscription-Region", _options.Region);
            }

            request.Content = JsonContent.Create(new[] { new { Text = text } });
            using var response = await _http.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Azure Translator returned {Status}", (int)response.StatusCode);
                return null;
            }

            var payload = await response.Content.ReadFromJsonAsync<List<AzureTranslateResult>>(cancellationToken);
            return payload?.FirstOrDefault()?.Translations?.FirstOrDefault()?.Text?.Trim();
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogWarning(ex, "Azure Translator call failed");
            return null;
        }
    }

    private sealed class AzureTranslateResult
    {
        [JsonPropertyName("translations")]
        public List<AzureTranslation>? Translations { get; set; }
    }

    private sealed class AzureTranslation
    {
        [JsonPropertyName("text")]
        public string? Text { get; set; }
    }
}

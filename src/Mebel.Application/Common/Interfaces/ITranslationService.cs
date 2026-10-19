namespace Mebel.Application.Common.Interfaces;

public interface ITranslationService
{
    Task<string?> TranslateMkToEnAsync(string text, CancellationToken cancellationToken = default);
}

namespace Mebel.Application.Common.Interfaces;

public interface IBotCheck
{
    Task<bool> VerifyAsync(string token, CancellationToken cancellationToken = default);
}

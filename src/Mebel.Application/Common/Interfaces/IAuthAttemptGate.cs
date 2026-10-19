namespace Mebel.Application.Common.Interfaces;

/// <summary>In-process attempt gate used before side effects (email queue).</summary>
public interface IAuthAttemptGate
{
    /// <summary>Returns true when the attempt is allowed; false when throttled.</summary>
    bool TryAcquire(string key, int maxAttempts, TimeSpan window);
}

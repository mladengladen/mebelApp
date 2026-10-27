using System.Collections.Concurrent;
using Mebel.Application.Common.Interfaces;

namespace Mebel.Application.Common.Security;

public sealed class AuthAttemptGate : IAuthAttemptGate
{
    private readonly ConcurrentDictionary<string, WindowCounter> _windows = new();
    private readonly TimeProvider _clock;

    public AuthAttemptGate(TimeProvider clock) => _clock = clock;

    public bool TryAcquire(string key, int maxAttempts, TimeSpan window)
    {
        if (maxAttempts <= 0)
        {
            return false;
        }

        var now = _clock.GetUtcNow().UtcDateTime;
        while (true)
        {
            var current = _windows.GetOrAdd(key, _ => new WindowCounter(now, 0));
            lock (current.Sync)
            {
                if (!_windows.TryGetValue(key, out var latest) || !ReferenceEquals(latest, current))
                {
                    continue;
                }

                if (now - current.WindowStart >= window)
                {
                    current.WindowStart = now;
                    current.Count = 1;
                    return true;
                }

                if (current.Count >= maxAttempts)
                {
                    return false;
                }

                current.Count += 1;
                return true;
            }
        }
    }

    private sealed class WindowCounter(DateTime windowStart, int count)
    {
        public object Sync { get; } = new();
        public DateTime WindowStart { get; set; } = windowStart;
        public int Count { get; set; } = count;
    }
}

namespace Mebel.Application.Common.Helpers;

public static class StoreTimeZone
{
    /// <summary>
    /// Resolves <see cref="Options.AppOptions.StoreTimeZone"/> (IANA, e.g. Europe/Skopje).
    /// Falls back to Europe/Belgrade when the host lacks the Skopje zone id.
    /// </summary>
    public static TimeZoneInfo Resolve(string? storeTimeZoneId)
    {
        var id = string.IsNullOrWhiteSpace(storeTimeZoneId) ? "Europe/Skopje" : storeTimeZoneId.Trim();
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById(id);
        }
        catch (TimeZoneNotFoundException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Belgrade");
        }
        catch (InvalidTimeZoneException)
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Belgrade");
        }
    }

    public static DateTime StartOfLocalDayUtc(DateOnly localDate, TimeZoneInfo tz)
    {
        var local = localDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(local, tz);
    }

    public static DateOnly ToLocalDate(DateTime utc, TimeZoneInfo tz)
    {
        var instant = utc.Kind switch
        {
            DateTimeKind.Utc => utc,
            DateTimeKind.Local => utc.ToUniversalTime(),
            _ => DateTime.SpecifyKind(utc, DateTimeKind.Utc),
        };
        var local = TimeZoneInfo.ConvertTimeFromUtc(instant, tz);
        return DateOnly.FromDateTime(local);
    }

    public static DateOnly TodayLocal(TimeProvider clock, TimeZoneInfo tz)
        => ToLocalDate(clock.GetUtcNow().UtcDateTime, tz);
}

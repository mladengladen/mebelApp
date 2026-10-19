/** IANA zone from App.StoreTimeZone (mirrored via Vite env). Handles DST — never hardcode UTC+2. */
export const STORE_TIME_ZONE =
  (import.meta.env.VITE_STORE_TIMEZONE as string | undefined)?.trim() || 'Europe/Skopje'

/**
 * Parse API order timestamps. DB stores UTC; ASP.NET may omit `Z` on Unspecified DateTime.
 * Naive ISO datetimes are treated as UTC (not browser-local).
 */
export function parseApiUtcDate(iso: string): Date {
  const s = iso.trim()
  if (!s) return new Date(NaN)

  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(s)) {
    return new Date(s)
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return new Date(`${s}T00:00:00.000Z`)
  }

  const normalized = s.includes('T') ? s : s.replace(' ', 'T')
  return new Date(`${normalized}Z`)
}

/** Format an order/history timestamp in the store timezone (Europe/Skopje by default). */
export function formatStoreDateTime(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'mk' ? 'mk-MK' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: STORE_TIME_ZONE,
    }).format(parseApiUtcDate(iso))
  } catch {
    return iso
  }
}

/** Date-only in store timezone (e.g. eligible-return dropdown labels). */
export function formatStoreDate(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'mk' ? 'mk-MK' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: STORE_TIME_ZONE,
    }).format(parseApiUtcDate(iso))
  } catch {
    return iso
  }
}

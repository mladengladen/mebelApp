/** Common dial codes; +389 (North Macedonia) is the default. */
export const DEFAULT_DIAL_CODE = '+389'

export type DialCodeOption = {
  dial: string
  /** ISO 3166-1 alpha-2 used for i18n label keys */
  iso: string
}

export const COUNTRY_DIAL_CODES: DialCodeOption[] = [
  { dial: '+389', iso: 'MK' },
  { dial: '+381', iso: 'RS' },
  { dial: '+382', iso: 'ME' },
  { dial: '+383', iso: 'XK' },
  { dial: '+355', iso: 'AL' },
  { dial: '+359', iso: 'BG' },
  { dial: '+30', iso: 'GR' },
  { dial: '+90', iso: 'TR' },
  { dial: '+385', iso: 'HR' },
  { dial: '+387', iso: 'BA' },
  { dial: '+386', iso: 'SI' },
  { dial: '+36', iso: 'HU' },
  { dial: '+43', iso: 'AT' },
  { dial: '+49', iso: 'DE' },
  { dial: '+39', iso: 'IT' },
  { dial: '+33', iso: 'FR' },
  { dial: '+44', iso: 'GB' },
  { dial: '+1', iso: 'US' },
]

/** Longest-prefix match so +389 wins over +38… style collisions. */
const DIALS_BY_LENGTH = [...COUNTRY_DIAL_CODES.map((c) => c.dial)].sort((a, b) => b.length - a.length)

export function splitPhone(raw: string | null | undefined): { dial: string; national: string } {
  if (!raw || !String(raw).trim()) {
    return { dial: DEFAULT_DIAL_CODE, national: '' }
  }
  let digits = String(raw).replace(/\D/g, '')
  const hadPlus = String(raw).trim().startsWith('+')
  if (!hadPlus && digits.startsWith('0')) {
    return { dial: DEFAULT_DIAL_CODE, national: digits.slice(1) }
  }
  const withPlus = '+' + digits
  for (const dial of DIALS_BY_LENGTH) {
    if (withPlus.startsWith(dial)) {
      return { dial, national: withPlus.slice(dial.length) }
    }
  }
  return { dial: DEFAULT_DIAL_CODE, national: digits.replace(/^389/, '') }
}

/** Client-side E.164 compose (mirrors server PhoneNormalizer length checks loosely). */
export function isLikelyE164(dial: string, national: string): boolean {
  const n = national.replace(/\D/g, '')
  if (!n) return false
  const full = `${dial}${n}`.replace(/\s/g, '')
  return /^\+\d{7,15}$/.test(full)
}

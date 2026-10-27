export function formatMKD(amount: number, locale = 'en'): string {
  return new Intl.NumberFormat(locale === 'mk' ? 'mk-MK' : 'en-MK', {
    style: 'currency',
    currency: 'MKD',
    maximumFractionDigits: 0,
  }).format(amount)
}

import { useTranslation } from 'react-i18next'
import { usePublicSettings } from '../../hooks/usePublicSettings'
import { formatMKD } from '../../lib/formatMKD'

/** Thin trust strip above the header: delivery, payment, and pickup, from public settings. */
export function AnnouncementBar() {
  const { t, i18n } = useTranslation('common')
  const settings = usePublicSettings()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  const threshold = Number(settings?.freeDeliveryThreshold ?? 0)
  const messages = [
    threshold > 0 ? t('announceFreeDelivery', { amount: formatMKD(threshold, locale) }) : null,
    t('announcePayment'),
    settings?.allowStorePickup && settings.storeAddress ? t('announcePickup', { address: settings.storeAddress }) : null,
  ].filter((m): m is string => Boolean(m))

  return (
    <div className="bg-[var(--color-inverse-bg)] text-[var(--color-inverse-text)]">
      <ul className="container-page flex min-h-9 items-center justify-center gap-8 py-2 text-center eyebrow text-[0.625rem] tracking-[0.12em] sm:text-[length:var(--text-2xs)] sm:tracking-[0.18em]">
        {messages.map((m, i) => (
          <li key={m} className={i === 0 ? 'block' : 'hidden lg:flex lg:items-center lg:gap-8'}>
            {i > 0 ? <span aria-hidden="true" className="size-[3px] rounded-full bg-[var(--color-inverse-muted)]" /> : null}
            {m}
          </li>
        ))}
      </ul>
    </div>
  )
}

import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon, type IconName } from '../../../../components/ui/Icon'
import { usePublicSettings } from '../../../../hooks/usePublicSettings'
import { formatMKD } from '../../../../lib/formatMKD'

type Service = { icon: IconName; title: string; body: string; to?: string }

/** Delivery, payment, returns and pickup promises, filled from public settings where they apply. */
export function ServiceStrip() {
  const { t, i18n } = useTranslation('home')
  const settings = usePublicSettings()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const threshold = Number(settings?.freeDeliveryThreshold ?? 0)

  const services: Service[] = [
    {
      icon: 'truck',
      title: t('serviceDeliveryTitle'),
      body: threshold > 0 ? t('serviceDeliveryFree', { amount: formatMKD(threshold, locale) }) : t('serviceDeliveryBody'),
    },
    { icon: 'card', title: t('servicePaymentTitle'), body: t('servicePaymentBody') },
    { icon: 'returnArrow', title: t('serviceReturnsTitle'), body: t('serviceReturnsBody'), to: '/legal/returns' },
    ...(settings?.allowStorePickup && settings.storeAddress
      ? [{ icon: 'pin' as const, title: t('servicePickupTitle'), body: t('servicePickupBody', { address: settings.storeAddress }) }]
      : []),
  ]

  return (
    <section aria-labelledby="home-services-title" className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
      <h2 id="home-services-title" className="sr-only">
        {t('servicesHeading')}
      </h2>
      <ul className="container-page grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:py-20">
        {services.map((s) => (
          <li key={s.title} className="space-y-3">
            <Icon name={s.icon} size={28} className="text-[var(--color-text)]" />
            <h3 className="font-display text-[1.375rem] font-medium leading-snug [font-synthesis:none]">{s.title}</h3>
            <p className="max-w-xs text-sm leading-relaxed text-[var(--color-text-muted)]">
              {s.body}{' '}
              {s.to ? (
                <Link to={s.to} className="text-[var(--color-text)] underline underline-offset-4">
                  {t('serviceReturnsLink')}
                </Link>
              ) : null}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

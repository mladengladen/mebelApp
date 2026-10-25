import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../../components/ui/Icon'
import { usePublicSettings } from '../../../hooks/usePublicSettings'
import { formatMKD } from '../../../lib/formatMKD'

/** Short delivery / payment / returns reassurance near buying actions. */
export function TrustList() {
  const { t, i18n } = useTranslation(['common', 'catalog'])
  const settings = usePublicSettings()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const threshold = Number(settings?.freeDeliveryThreshold ?? 0)

  return (
    <ul className="space-y-3 text-sm text-[var(--color-text-soft)]">
      <li className="flex items-start gap-3">
        <Icon name="truck" size={20} className="mt-px" />
        {threshold > 0 ? t('common:announceFreeDelivery', { amount: formatMKD(threshold, locale) }) : t('catalog:trustDelivery')}
      </li>
      <li className="flex items-start gap-3">
        <Icon name="card" size={20} className="mt-px" />
        {t('common:announcePayment')}
      </li>
      <li className="flex items-start gap-3">
        <Icon name="returnArrow" size={20} className="mt-px" />
        <Link to="/legal/returns" className="underline underline-offset-4 hover:text-[var(--color-text)]">
          {t('catalog:trustReturns')}
        </Link>
      </li>
    </ul>
  )
}

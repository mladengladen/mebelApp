import { useTranslation } from 'react-i18next'
import { StatusPill } from '../../../../components/ui/StatusPill'
import { ORDER_STATUS_TONE } from '../constants/orderStatus'

export function OrderStatusPill({ status }: { status: number }) {
  const { t } = useTranslation('orders')
  return <StatusPill tone={ORDER_STATUS_TONE[status] ?? 'neutral'}>{t(`statuses.${status}`)}</StatusPill>
}

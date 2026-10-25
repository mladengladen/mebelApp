import { clsx } from 'clsx'
import { useTranslation } from 'react-i18next'
import { Icon } from '../../../../components/ui/Icon'
import { ORDER_STATUS } from '../constants/orderStatus'

const STEPS = [ORDER_STATUS.InProcess, ORDER_STATUS.Processed, ORDER_STATUS.Completed] as const

/** Received → being prepared → completed, drawn from the order's status key. Canceled orders show a note instead. */
export function OrderProgress({ status }: { status: number }) {
  const { t } = useTranslation('orders')

  if (status === ORDER_STATUS.Canceled) {
    return (
      <p className="rounded-[var(--radius-sm)] bg-[var(--color-surface)] px-5 py-4 text-sm text-[var(--color-text-soft)]">
        {t('canceledNote')}
      </p>
    )
  }

  const current = STEPS.indexOf(status as (typeof STEPS)[number])

  return (
    <ol className="grid grid-cols-3 gap-2" aria-label={t('progressLabel')}>
      {STEPS.map((step, i) => {
        const done = i <= current
        return (
          <li key={step} className="space-y-3" aria-current={i === current ? 'step' : undefined}>
            <span
              aria-hidden="true"
              className={clsx('block h-px w-full', done ? 'bg-[var(--color-text)]' : 'bg-[var(--color-border-strong)]')}
            />
            <span className={clsx('flex items-start gap-2 text-xs sm:text-sm', done ? 'text-[var(--color-text)]' : 'text-[var(--color-text-muted)]')}>
              {done ? <Icon name="check" size={16} className="mt-px hidden sm:block" /> : null}
              {t(`progress.${step}`)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

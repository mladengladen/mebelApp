import { clsx } from 'clsx'
import { useTranslation } from 'react-i18next'
import type { StockStateDto } from '../types/catalog'

/** Stock state from the server, always as text (never color alone). */
export function StockLabel({ stock, className }: { stock: StockStateDto; className?: string }) {
  const { t } = useTranslation('catalog')
  const tone =
    stock.state === 'OutOfStock'
      ? 'bg-[var(--color-text-muted)]'
      : stock.state === 'LowStock'
        ? 'bg-[var(--color-accent)]'
        : 'bg-[var(--color-success)]'
  const text =
    stock.state === 'OutOfStock'
      ? t('outOfStock')
      : stock.state === 'LowStock'
        ? t('onlyNLeft', { count: stock.stockLeft ?? 0 })
        : t('inStock')

  return (
    <p className={clsx('inline-flex items-center gap-2 text-sm', stock.state === 'LowStock' ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-soft)]', className)}>
      <span aria-hidden="true" className={clsx('size-1.5 rounded-full', tone)} />
      {text}
    </p>
  )
}

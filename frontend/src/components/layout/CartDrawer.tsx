import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { useCart } from '../../lib/cart/CartContext'
import { formatMKD } from '../../lib/formatMKD'

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation('common')
  const { items, removeItem, setQuantity } = useCart()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  // Display-only total until Phase 4 server pricing endpoint.
  const total = items.reduce((sum, i) => sum + i.finalPrice * i.quantity, 0)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[var(--z-drawer)]" role="dialog" aria-modal="true" aria-label={t('cart')}>
      <button type="button" className="absolute inset-0 bg-[var(--color-overlay)]" aria-label={t('close')} onClick={onClose} />
      <aside className="animate-drawer-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)]">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
          <h2 className="text-lg font-semibold">{t('cart')}</h2>
          <Button variant="ghost" type="button" onClick={onClose}>
            {t('close')}
          </Button>
        </div>
        <div className="flex-1 overflow-auto px-4 py-4">
          {items.length === 0 ? (
            <EmptyState title={t('cartEmpty')} description={t('cartEmptyHint')} />
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-3 border-b border-[var(--color-border)] pb-4">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="" className="h-16 w-16 rounded-[var(--radius-md)] object-cover" />
                  ) : (
                    <div className="h-16 w-16 rounded-[var(--radius-md)] bg-[var(--color-surface)]" />
                  )}
                  <div className="flex-1 space-y-1">
                    <Link to={`/articles/${item.articleSlug}`} className="font-medium" onClick={onClose}>
                      {item.articleName}
                    </Link>
                    <p className="text-sm tabular-nums">{formatMKD(item.finalPrice, locale)}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="min-h-9 min-w-9 rounded border border-[var(--color-border)]"
                        onClick={() => setQuantity(item.variantId, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span className="tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        className="min-h-9 min-w-9 rounded border border-[var(--color-border)]"
                        onClick={() => setQuantity(item.variantId, item.quantity + 1)}
                      >
                        +
                      </button>
                      <button type="button" className="ml-auto text-sm text-[var(--color-text-muted)]" onClick={() => removeItem(item.variantId)}>
                        {t('close')}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="sticky bottom-0 border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
          <div className="mb-3 flex justify-between text-sm">
            <span>{t('total')}</span>
            <span className="font-semibold tabular-nums">{formatMKD(total, locale)}</span>
          </div>
          <Button type="button" className="w-full" disabled>
            {t('order')}
          </Button>
        </div>
      </aside>
    </div>
  )
}

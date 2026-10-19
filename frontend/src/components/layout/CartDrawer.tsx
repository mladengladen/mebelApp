import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Modal } from '../ui/Modal'
import { Spinner } from '../ui/Spinner'
import { useCart } from '../../lib/cart/CartContext'
import { useAuth } from '../../lib/auth/AuthContext'
import { apiFetch } from '../../lib/api/client'
import { formatMKD } from '../../lib/formatMKD'
import {
  CART_SUBTOTAL_DELIVERY_METHOD,
  priceCart,
  validateCart,
  type RemovedCartItem,
} from '../../features/shop/cart/api/cartApi'

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation(['common', 'checkout'])
  const { items, removeItem, setQuantity, removeMany, replaceMeta } = useCart()
  const { user, authFetch } = useAuth()
  const fetcher = user ? authFetch : apiFetch
  const navigate = useNavigate()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [subtotal, setSubtotal] = useState(0)
  const [discountTotal, setDiscountTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [ordering, setOrdering] = useState(false)
  const [removed, setRemoved] = useState<RemovedCartItem[] | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const cartKey = items.map((i) => `${i.variantId}:${i.quantity}`).join('|')

  useEffect(() => {
    if (!open || items.length === 0) {
      setSubtotal(0)
      setDiscountTotal(0)
      return
    }
    let cancelled = false
    setLoading(true)
    const snapshot = items.map((i) => ({
      variantId: i.variantId,
      quantity: i.quantity,
      displayedFinalUnitPrice: i.finalPrice,
    }))
    void (async () => {
      try {
        // Subtotal only — no delivery fee until checkout chooses Delivery vs Pickup.
        const priced = await priceCart(snapshot, CART_SUBTOTAL_DELIVERY_METHOD, fetcher)
        if (cancelled) return
        setSubtotal(priced.subtotal)
        setDiscountTotal(priced.discountTotal)
        replaceMeta(
          priced.lines.map((l) => ({
            variantId: l.variantId,
            quantity: l.quantity,
            articleName: l.articleName,
            articleSlug: l.articleSlug,
            finalPrice: l.unitPrice.finalPrice,
            imageUrl: l.imageUrl,
          })),
        )
      } catch {
        if (!cancelled) {
          setSubtotal(0)
          setDiscountTotal(0)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // cartKey captures variantId+qty only so price meta updates do not re-fetch forever.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [open, cartKey, replaceMeta, fetcher])

  async function onOrder() {
    setOrdering(true)
    try {
      const result = await validateCart(
        items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
          displayedFinalUnitPrice: i.finalPrice,
        })),
        CART_SUBTOTAL_DELIVERY_METHOD,
        fetcher,
      )
      if (!result.ok && result.removedItems.length > 0) {
        removeMany(result.removedItems.map((r) => r.variantId))
        setRemoved(result.removedItems)
        return
      }
      if (!result.ok) {
        setRemoved([{ variantId: 0, articleName: '', reasonCode: result.errorCode ?? 'generic' }])
        return
      }
      onClose()
      navigate('/checkout')
    } finally {
      setOrdering(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[var(--z-drawer)]" role="dialog" aria-modal="true" aria-label={t('common:cart')}>
      <button type="button" className="absolute inset-0 bg-[var(--color-overlay)]" aria-label={t('common:close')} onClick={onClose} />
      <aside className="animate-drawer-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)]">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
          <h2 className="text-lg font-semibold">{t('common:cart')}</h2>
          <Button variant="ghost" type="button" onClick={onClose}>
            {t('common:close')}
          </Button>
        </div>
        <div className="flex-1 overflow-auto px-4 py-4" aria-live="polite">
          {items.length === 0 ? (
            <EmptyState title={t('common:cartEmpty')} description={t('common:cartEmptyHint')} />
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
                    {item.articleSlug ? (
                      <Link to={`/articles/${item.articleSlug}`} className="font-medium" onClick={onClose}>
                        {item.articleName ?? `#${item.variantId}`}
                      </Link>
                    ) : (
                      <p className="font-medium">{item.articleName ?? `#${item.variantId}`}</p>
                    )}
                    <p className="text-sm tabular-nums">
                      {item.finalPrice != null ? formatMKD(item.finalPrice, locale) : '—'}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="min-h-11 min-w-11 rounded border border-[var(--color-border)]"
                        onClick={() => setQuantity(item.variantId, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span className="tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        className="min-h-11 min-w-11 rounded border border-[var(--color-border)]"
                        onClick={() => setQuantity(item.variantId, item.quantity + 1)}
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="ml-auto text-sm text-[var(--color-text-muted)]"
                        onClick={() => removeItem(item.variantId)}
                      >
                        {t('common:close')}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="sticky bottom-0 border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
          <div className="mb-1 space-y-1 text-sm">
            {discountTotal > 0 ? (
              <div className="flex justify-between text-[var(--color-text-muted)]">
                <span>{t('checkout:discount')}</span>
                <span className="tabular-nums">−{formatMKD(discountTotal, locale)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span>{t('checkout:subtotal')}</span>
              <span className="font-semibold tabular-nums">
                {loading ? <Spinner /> : formatMKD(subtotal, locale)}
              </span>
            </div>
          </div>
          <p className="mb-3 text-xs text-[var(--color-text-muted)]">{t('checkout:deliveryAtCheckout')}</p>
          <Button type="button" className="w-full" disabled={items.length === 0 || ordering || loading} onClick={() => void onOrder()}>
            {t('common:order')}
          </Button>
        </div>
      </aside>

      <Modal
        open={removed != null}
        title={t('checkout:removedTitle')}
        onClose={() => setRemoved(null)}
      >
        <ul className="mb-4 space-y-2 text-sm">
          {removed?.map((r) => (
            <li key={`${r.variantId}-${r.reasonCode}`}>
              {r.articleName ? <strong>{r.articleName}</strong> : null}{' '}
              {t(`checkout:removeReasons.${r.reasonCode}`, { defaultValue: t('checkout:removeReasons.generic') })}
            </li>
          ))}
        </ul>
        <Button type="button" className="w-full" onClick={() => setRemoved(null)}>
          {t('common:close')}
        </Button>
      </Modal>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Modal } from '../ui/Modal'
import { Spinner } from '../ui/Spinner'
import { Icon } from '../ui/Icon'
import { useDialog } from '../../hooks/useDialog'
import { usePublicSettings } from '../../hooks/usePublicSettings'
import { cartLineKey, useCart } from '../../lib/cart/CartContext'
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
  const { items, count, removeItem, setQuantity, removeMany, replaceMeta } = useCart()
  const { user, authFetch } = useAuth()
  const fetcher = user ? authFetch : apiFetch
  const navigate = useNavigate()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [subtotal, setSubtotal] = useState(0)
  const [discountTotal, setDiscountTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [ordering, setOrdering] = useState(false)
  const [removed, setRemoved] = useState<RemovedCartItem[] | null>(null)

  const panelRef = useRef<HTMLElement>(null)
  useDialog(panelRef, open, onClose)
  const settings = usePublicSettings()
  const freeDeliveryThreshold = Number(settings?.freeDeliveryThreshold ?? 0)

  const cartKey = items.map((i) => `${cartLineKey(i)}:${i.quantity}`).join('|')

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
            fabricMaterialName: l.fabricMaterialName ?? null,
            fabricName: l.fabricName ?? null,
            colorName: l.colorName ?? null,
            dimensions: l.dimensions ?? null,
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
        removeMany(result.removedItems)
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
    <div className="fixed inset-0 z-[var(--z-drawer)]">
      <div className="animate-fade-in absolute inset-0 bg-[var(--color-overlay)]" aria-hidden="true" onClick={onClose} />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('common:cart')}
        tabIndex={-1}
        className="animate-drawer-in absolute inset-y-0 right-0 flex w-full flex-col bg-[var(--color-bg)] shadow-[var(--shadow-md)] outline-none sm:max-w-[28rem]"
      >
        <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between border-b border-[var(--color-border)] px-6">
          <h2 className="text-[1.75rem] leading-none">
            {t('common:cart')}
            {items.length > 0 ? (
              <span className="ml-3 align-middle font-sans text-sm tracking-normal text-[var(--color-text-muted)] tabular-nums">
                ({count})
              </span>
            ) : null}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="-mr-3 inline-flex size-11 items-center justify-center rounded-[var(--radius-md)] hover:bg-[var(--color-surface)]"
          >
            <Icon name="close" size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-auto px-6" aria-live="polite">
          {items.length === 0 ? (
            <EmptyState
              title={t('common:cartEmpty')}
              description={t('common:cartEmptyHint')}
              action={
                <Link to="/articles" onClick={onClose} className="eyebrow link-underline">
                  {t('common:browseArticles')}
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {items.map((item) => (
                <li key={cartLineKey(item)} className="flex gap-4 py-6">
                  <div className="aspect-[3/2] w-24 shrink-0 self-start overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface)]">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt="" width={96} height={64} className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      {item.articleSlug ? (
                        <Link
                          to={`/articles/${item.articleSlug}`}
                          className="font-display text-[1.25rem] font-medium leading-snug hover:underline"
                          onClick={onClose}
                        >
                          {item.articleName ?? `#${item.variantId}`}
                        </Link>
                      ) : (
                        <p className="font-display text-[1.25rem] font-medium leading-snug">{item.articleName ?? `#${item.variantId}`}</p>
                      )}
                      <p className="shrink-0 text-sm font-medium tabular-nums">
                        {item.finalPrice != null ? formatMKD(item.finalPrice, locale) : '—'}
                      </p>
                    </div>
                    {[item.fabricMaterialName, item.fabricName, item.colorName, item.dimensions].filter(Boolean).length ? (
                      <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                        {[item.fabricMaterialName, item.fabricName, item.colorName, item.dimensions].filter(Boolean).join(' · ')}
                      </p>
                    ) : null}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)]">
                        <button
                          type="button"
                          aria-label={t('common:decreaseQuantity')}
                          className="inline-flex size-11 items-center justify-center hover:bg-[var(--color-surface)]"
                          onClick={() => setQuantity(item.variantId, item.quantity - 1)}
                        >
                          <Icon name="minus" size={16} />
                        </button>
                        <span className="min-w-8 text-center text-sm tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={t('common:increaseQuantity')}
                          className="inline-flex size-11 items-center justify-center hover:bg-[var(--color-surface)]"
                          onClick={() => setQuantity(item.variantId, item.quantity + 1)}
                        >
                          <Icon name="plus" size={16} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="min-h-11 text-xs text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-text)] hover:underline"
                        onClick={() => removeItem(item.variantId)}
                      >
                        {t('common:remove')}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-6 pb-6 pt-5">
          <dl className="mb-1 space-y-1 text-sm">
            {discountTotal > 0 ? (
              <div className="flex justify-between text-[var(--color-text-muted)]">
                <dt>{t('checkout:discount')}</dt>
                <dd className="tabular-nums">−{formatMKD(discountTotal, locale)}</dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between">
              <dt className="eyebrow">{t('checkout:subtotal')}</dt>
              <dd className="font-display text-[1.5rem] font-medium lining-nums tabular-nums">
                {loading ? <Spinner /> : formatMKD(subtotal, locale)}
              </dd>
            </div>
          </dl>
          <p className="mb-4 text-xs text-[var(--color-text-muted)]">{t('checkout:deliveryAtCheckout')}</p>
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={items.length === 0 || ordering || loading}
            onClick={() => void onOrder()}
          >
            {t('common:order')}
            <Icon name="arrowRight" size={16} />
          </Button>
          <ul className="mt-4 space-y-1 text-xs text-[var(--color-text-muted)]">
            {freeDeliveryThreshold > 0 ? (
              <li className="flex items-center gap-2">
                <Icon name="truck" size={16} />
                {t('common:announceFreeDelivery', { amount: formatMKD(freeDeliveryThreshold, locale) })}
              </li>
            ) : null}
            <li className="flex items-center gap-2">
              <Icon name="card" size={16} />
              {t('common:announcePayment')}
            </li>
          </ul>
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

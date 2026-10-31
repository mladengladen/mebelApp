import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Button } from '../../../components/ui/Button'
import { Icon } from '../../../components/ui/Icon'
import { Input } from '../../../components/ui/Input'
import { Modal } from '../../../components/ui/Modal'
import { Toast, type ToastMessage } from '../../../components/ui/Toast'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatMKD } from '../../../lib/formatMKD'
import { formatStoreDateTime } from '../../../lib/formatStoreDateTime'
import {
  changeAdminOrderStatus,
  getAdminOrder,
  type AdminOrderDetail,
} from '../api/adminOrdersApi'
import { AdminPage } from '../components/AdminPage'
import { Avatar } from '../components/Avatar'
import { StatusPill, type AdminStatusTone } from '../components/StatusPill'
import '../components/adminOps.css'
import '../components/adminOrderDetail.css'

const STEPS = [1, 2, 3] as const

function orderTone(status: number): AdminStatusTone {
  if (status === 3) return 'green'
  if (status === 4) return 'grey'
  if (status === 2) return 'amber'
  return 'blue'
}

function paymentTone(status: number): AdminStatusTone {
  if (status === 2) return 'green'
  if (status === 3) return 'red'
  return 'amber'
}

function historyDot(status: number): string {
  if (status === 3) return '#2F5D3A'
  if (status === 4) return '#8A8379'
  if (status === 2) return '#7A4B08'
  return '#2D4A73'
}

function moveLabelKey(status: number): string {
  if (status === 2) return 'moveToPrepared'
  if (status === 3) return 'moveToCompleted'
  if (status === 4) return 'cancelOrder'
  return 'confirmStatus'
}

export function AdminOrderDetailPage() {
  const { id } = useParams()
  const orderId = Number(id)
  const { t, i18n } = useTranslation(['admin', 'orders', 'common'])
  const { authFetch } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'

  const [order, setOrder] = useState<AdminOrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const [pendingStatus, setPendingStatus] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastTimer = useRef<number | null>(null)

  const showToast = useCallback((message: ToastMessage) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const load = useCallback(async () => {
    if (!Number.isFinite(orderId) || orderId <= 0) {
      setNotFound(true)
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(false)
    setNotFound(false)
    try {
      setOrder(await getAdminOrder(orderId, authFetch))
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 404) setNotFound(true)
      else setLoadError(true)
      setOrder(null)
    } finally {
      setLoading(false)
    }
  }, [orderId, authFetch])

  useEffect(() => {
    void load()
  }, [load])

  async function confirmStatusChange() {
    if (!order || pendingStatus == null) return
    setSaving(true)
    try {
      const updated = await changeAdminOrderStatus(order.id, pendingStatus, note, authFetch)
      setOrder(updated)
      setPendingStatus(null)
      setNote('')
      showToast({ kind: 'success', text: t('admin:statusChanged') })
    } catch (err) {
      const code = (err as { code?: string }).code
      showToast({
        kind: 'error',
        text: t(`admin:errors.${code ?? 'generic'}`, {
          defaultValue: t('admin:errors.statusFailed'),
        }),
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="aod space-y-4 py-4">
        <div className="aod-skeleton h-10 w-40" />
        <div className="aod-skeleton h-16 w-2/3" />
        <div className="aod-skeleton h-20 w-full" />
        <div className="aod-layout">
          <div className="space-y-4">
            <div className="aod-skeleton h-48" />
            <div className="aod-skeleton h-32" />
          </div>
          <div className="aod-skeleton h-64" />
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="space-y-4 py-8">
        <p role="alert" className="text-[var(--color-danger)]">
          {t('admin:errors.ordersLoadFailed')}
        </p>
        <Button type="button" onClick={() => void load()}>
          {t('admin:retry')}
        </Button>
        <Link to="/admin/orders" className="block text-sm text-[var(--color-accent)]">
          {t('admin:backToOrders')}
        </Link>
      </div>
    )
  }

  if (notFound || !order) {
    return (
      <div className="space-y-4 py-8">
        <p role="alert">{t('admin:orderNotFoundFriendly')}</p>
        <Link
          to="/admin/orders"
          className="inline-flex min-h-11 items-center text-[var(--color-accent)]"
        >
          {t('admin:backToOrders')}
        </Link>
      </div>
    )
  }

  const recipient = [order.shipFirstName, order.shipLastName].filter(Boolean).join(' ').trim()
  const customerName =
    order.customerLabel?.trim() ||
    recipient ||
    (order.userId == null ? t('admin:guestCheckout') : order.contactEmail) ||
    t('admin:guestCheckout')
  const street = [
    [order.shipStreet, order.shipStreetNumber].filter(Boolean).join(' '),
    [order.shipBuildingNumber, order.shipBlockEntrance, order.shipApartment].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ')

  const forward = order.allowedNextStatuses.filter((s) => s !== 4)
  const canCancel = order.allowedNextStatuses.includes(4)
  const terminal = order.allowedNextStatuses.length === 0

  const paymentLabel = `${t(`orders:paymentStatuses.${order.paymentStatus}`)} (${t(
    `orders:paymentMethods.${order.paymentMethod}`,
  )})`

  return (
    <AdminPage
      back={{ to: '/admin/orders', label: t('admin:ordersTitle') }}
      title={
        <span className="tabular-nums">
          {t('admin:orderTitle', { number: order.orderNumber })}
        </span>
      }
      description={
        <div className="aod-meta">
          <StatusPill tone={orderTone(order.status)}>{t(`orders:statuses.${order.status}`)}</StatusPill>
          <StatusPill tone={paymentTone(order.paymentStatus)}>{paymentLabel}</StatusPill>
          <span className="aod-meta__placed">
            {t('admin:placedPrefix')} {formatStoreDateTime(order.createdAt, locale)}
          </span>
        </div>
      }
    >
      <div className="aod admin-ops">
        {order.status === 4 ? (
          <div className="aod-canceled">{t('orders:statuses.4')}</div>
        ) : (
          <div className="aod-stepper" role="list" aria-label={t('admin:orderProgress')}>
            {STEPS.map((step, idx) => {
              const done = order.status > step
              const current = order.status === step
              return (
                <div key={step} className="contents">
                  <div
                    role="listitem"
                    className={clsx(
                      'aod-step',
                      current && 'aod-step--current',
                      done && 'aod-step--done',
                    )}
                  >
                    <span className="aod-step__circle">{step}</span>
                    <span className="aod-step__label">{t(`orders:statuses.${step}`)}</span>
                  </div>
                  {idx < STEPS.length - 1 ? (
                    <div
                      className={clsx('aod-step__line', order.status > step && 'aod-step__line--done')}
                      aria-hidden
                    />
                  ) : null}
                </div>
              )
            })}
          </div>
        )}

        <div className="aod-layout">
          <div className="min-w-0 space-y-5">
            <section className="aod-card">
              <h2 className="aod-card__title">{t('orders:items')}</h2>
              {order.items.map((item) => (
                <div key={`${item.variantId}-${item.sku}`} className="aod-item">
                  <div className="aod-item__thumb" aria-hidden>
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt="" />
                    ) : (
                      <Icon name="grid" size={22} />
                    )}
                  </div>
                  <div className="aod-item__body">
                    <p className="aod-item__name">{item.articleName}</p>
                    <div className="aod-chips">
                      {item.fabric || item.material ? (
                        <span className="aod-chip">{item.fabric || item.material}</span>
                      ) : null}
                      {item.color ? (
                        <span className="aod-chip">
                          {item.colorHex ? (
                            <span
                              className="aod-chip__dot"
                              style={{ background: item.colorHex }}
                              aria-hidden
                            />
                          ) : null}
                          {item.color}
                        </span>
                      ) : null}
                      {item.dimensions ? <span className="aod-chip">{item.dimensions}</span> : null}
                    </div>
                    <p className="aod-item__qty">
                      {t('orders:qty')} {item.quantity}
                    </p>
                  </div>
                  <p className="aod-item__price">{formatMKD(item.lineTotal, locale)}</p>
                </div>
              ))}

              <dl className="aod-totals">
                <div className="aod-totals__row">
                  <dt>{t('orders:subtotal')}</dt>
                  <dd>{formatMKD(order.subtotal, locale)}</dd>
                </div>
                {order.discountTotal > 0 ? (
                  <div className="aod-totals__row">
                    <dt>{t('orders:discount')}</dt>
                    <dd>
                      − {formatMKD(order.discountTotal, locale)}
                    </dd>
                  </div>
                ) : null}
                <div className="aod-totals__row">
                  <dt>{t('orders:deliveryFee')}</dt>
                  <dd>{formatMKD(order.deliveryFee, locale)}</dd>
                </div>
                <div className="aod-totals__row aod-totals__row--total">
                  <dt>{t('orders:total')}</dt>
                  <dd>{formatMKD(order.total, locale)}</dd>
                </div>
              </dl>
            </section>

            <section className="aod-card">
              <h2 className="aod-card__title">{t('orders:history')}</h2>
              <ol className="aod-history">
                {order.history.map((h) => (
                  <li key={h.id} className="aod-history__item">
                    <div className="aod-history__rail" aria-hidden>
                      <span
                        className="aod-history__dot"
                        style={{ background: historyDot(h.newStatus) }}
                      />
                      <span className="aod-history__line" />
                    </div>
                    <div>
                      <p className="aod-history__status">{t(`orders:statuses.${h.newStatus}`)}</p>
                      <p className="aod-history__meta">
                        {formatStoreDateTime(h.createdAt, locale)}
                        {h.note ? ` — ${h.note}` : null}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="aod-side min-w-0">
            <section className="aod-card">
              <p className="aod-card__label">{t('admin:changeStatus')}</p>
              <p className="mb-3 text-sm text-[var(--aod-mute,#6b6358)]">
                {t('admin:currentStatus')}: <strong>{t(`orders:statuses.${order.status}`)}</strong>
              </p>
              {terminal ? (
                <p className="text-sm text-[var(--aod-mute,#6b6358)]">{t('admin:noFurtherActions')}</p>
              ) : (
                <div className="aod-status-btns">
                  {forward.map((s) => (
                    <Button
                      key={s}
                      type="button"
                      className="admin-primary-btn"
                      disabled={saving}
                      onClick={() => setPendingStatus(s)}
                    >
                      {t(`admin:${moveLabelKey(s)}`)}
                    </Button>
                  ))}
                  {canCancel ? (
                    <button
                      type="button"
                      className="aod-danger-btn"
                      disabled={saving}
                      onClick={() => setPendingStatus(4)}
                    >
                      {t('admin:cancelOrder')}
                    </button>
                  ) : null}
                </div>
              )}
            </section>

            <section className="aod-card">
              <p className="aod-card__label">{t('admin:customerCard')}</p>
              <div className="aod-customer">
                <Avatar name={customerName} size={40} />
                <div className="min-w-0">
                  <p className="aod-customer__name">{customerName}</p>
                  {order.contactEmail ? (
                    <a className="aod-customer__link" href={`mailto:${order.contactEmail}`}>
                      {order.contactEmail}
                    </a>
                  ) : null}
                  {order.contactPhone ? (
                    <a className="aod-customer__link" href={`tel:${order.contactPhone.replace(/\s/g, '')}`}>
                      {order.contactPhone}
                    </a>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="aod-card">
              <p className="aod-card__label">{t('admin:shipToCard')}</p>
              {order.deliveryMethod === 1 ? (
                <p className="aod-ship__name">{t('admin:storePickupLabel')}</p>
              ) : (
                <>
                  {recipient ? <p className="aod-ship__name">{recipient}</p> : null}
                  {street ? <p className="aod-ship__line">{street}</p> : null}
                  {order.shipSettlement ? (
                    <p className="aod-ship__line">{order.shipSettlement}</p>
                  ) : null}
                </>
              )}
            </section>

            <section className="aod-card">
              <p className="aod-card__label">{t('admin:paymentDeliveryCard')}</p>
              <dl>
                <div className="aod-pay-row">
                  <dt>{t('orders:payment')}</dt>
                  <dd>
                    <StatusPill tone={paymentTone(order.paymentStatus)}>{paymentLabel}</StatusPill>
                  </dd>
                </div>
                <div className="aod-pay-row">
                  <dt>{t('orders:delivery')}</dt>
                  <dd>
                    {order.deliveryMethod === 1
                      ? t('admin:storePickupShort')
                      : t('admin:homeDelivery')}
                  </dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </div>

      <Modal
        open={pendingStatus != null}
        title={t('admin:confirmStatusTitle', {
          status: pendingStatus != null ? t(`orders:statuses.${pendingStatus}`) : '',
        })}
        onClose={() => {
          if (!saving) {
            setPendingStatus(null)
            setNote('')
          }
        }}
      >
        <p className="mb-3 text-sm text-[var(--color-text-muted)]">{t('admin:confirmStatusBody')}</p>
        <label className="mb-4 block space-y-1 text-sm">
          <span>{t('admin:statusNote')}</span>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button type="button" disabled={saving} onClick={() => void confirmStatusChange()}>
            {saving ? t('common:loading') : t('admin:confirmStatus')}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={saving}
            onClick={() => {
              setPendingStatus(null)
              setNote('')
            }}
          >
            {t('common:close')}
          </Button>
        </div>
      </Modal>

      <Toast toast={toast} />
    </AdminPage>
  )
}

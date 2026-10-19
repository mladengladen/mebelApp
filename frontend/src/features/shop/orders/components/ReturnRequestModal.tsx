import { type FormEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { Modal } from '../../../../components/ui/Modal'
import { Spinner } from '../../../../components/ui/Spinner'
import {
  clampReturnQuantity,
  createReturnRequest,
  formatEligibleReturnLabel,
  listEligibleReturnItems,
  type EligibleReturnItem,
} from '../api/returnsApi'

export function ReturnRequestModal({
  open,
  onClose,
  fetcher,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  fetcher: (input: string, init?: RequestInit) => Promise<Response>
  onCreated: () => void
}) {
  const { t, i18n } = useTranslation(['orders', 'common'])
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [items, setItems] = useState<EligibleReturnItem[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [orderItemId, setOrderItemId] = useState<number | ''>('')
  const [quantity, setQuantity] = useState(1)
  const [reason, setReason] = useState('')
  const [image, setImage] = useState<File | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setError(null)
    void (async () => {
      try {
        const list = await listEligibleReturnItems(fetcher)
        if (cancelled) return
        setItems(list)
        if (list[0]) {
          setOrderItemId(list[0].orderItemId)
          setQuantity(1)
        } else {
          setOrderItemId('')
        }
      } catch {
        if (!cancelled) setError(t('orders:returns.errors.loadEligible'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, fetcher, t])

  const selected = items.find((i) => i.orderItemId === orderItemId)
  const eligibleMax = selected?.availableQuantity ?? 1

  function setClampedQuantity(raw: number) {
    setQuantity(clampReturnQuantity(raw, eligibleMax))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!orderItemId || !selected) return
    const qty = clampReturnQuantity(quantity, selected.availableQuantity)
    setQuantity(qty)
    setSaving(true)
    setError(null)
    try {
      await createReturnRequest(
        {
          orderItemId: Number(orderItemId),
          quantity: qty,
          reason: reason.trim(),
          image,
        },
        fetcher,
      )
      onCreated()
      onClose()
      setReason('')
      setImage(null)
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(
        t(`orders:returns.errors.${code ?? 'generic'}`, {
          defaultValue: t('orders:returns.errors.generic'),
        }),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} title={t('orders:returns.requestTitle')} onClose={onClose}>
      {loading ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-[var(--color-text-muted)]">{t('orders:returns.noneEligible')}</p>
      ) : (
        <form className="space-y-4" onSubmit={(e) => void onSubmit(e)}>
          <label className="block space-y-1 text-sm">
            <span>{t('orders:returns.pickItem')}</span>
            <select
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
              value={orderItemId}
              onChange={(e) => {
                const id = Number(e.target.value)
                setOrderItemId(id)
                const next = items.find((i) => i.orderItemId === id)
                setQuantity(clampReturnQuantity(1, next?.availableQuantity ?? 1))
              }}
              required
            >
              {items.map((i) => (
                <option key={i.orderItemId} value={i.orderItemId}>
                  {formatEligibleReturnLabel(i, locale)}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('orders:returns.quantity')}</span>
            <Input
              type="number"
              min={1}
              max={eligibleMax}
              value={String(quantity)}
              onChange={(e) => setClampedQuantity(Number(e.target.value))}
              required
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('orders:returns.reason')}</span>
            <textarea
              className="min-h-24 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={2000}
              required
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('orders:returns.imageOptional')}</span>
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
          </label>
          {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? t('orders:returns.submitting') : t('orders:returns.submit')}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              {t('common:close')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}

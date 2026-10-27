import { type FormEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert } from '../../../../components/ui/Alert'
import { Button } from '../../../../components/ui/Button'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { Modal } from '../../../../components/ui/Modal'
import { Select } from '../../../../components/ui/Select'
import { Spinner } from '../../../../components/ui/Spinner'
import { Textarea } from '../../../../components/ui/Textarea'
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
        <div className="space-y-6">
          <p className="text-sm leading-relaxed text-[var(--color-text-soft)]">{t('orders:returns.noneEligible')}</p>
          <Button type="button" variant="secondary" className="w-full" onClick={onClose}>
            {t('common:close')}
          </Button>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={(e) => void onSubmit(e)}>
          <p className="text-sm leading-relaxed text-[var(--color-text-soft)]">{t('orders:returns.intro')}</p>
          <FormField label={t('orders:returns.pickItem')} required>
            {(field) => (
              <Select
                {...field}
                className="w-full"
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
              </Select>
            )}
          </FormField>
          <FormField label={t('orders:returns.quantity')} required hint={t('orders:returns.quantityHint', { count: eligibleMax })}>
            {(field) => (
              <Input
                {...field}
                type="number"
                inputMode="numeric"
                min={1}
                max={eligibleMax}
                value={String(quantity)}
                onChange={(e) => setClampedQuantity(Number(e.target.value))}
                required
                className="max-w-32"
              />
            )}
          </FormField>
          <FormField label={t('orders:returns.reason')} required>
            {(field) => <Textarea {...field} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={2000} required />}
          </FormField>
          <FormField label={t('orders:returns.imageOptional')} hint={t('orders:returns.imageHint')}>
            {(field) => (
              <Input
                {...field}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                className="py-2.5 text-sm file:mr-4 file:rounded-[var(--radius-sm)] file:border-0 file:bg-[var(--color-surface)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:uppercase file:tracking-[var(--tracking-button)] file:text-[var(--color-text)]"
              />
            )}
          </FormField>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
            <Button type="submit" disabled={saving} className="sm:flex-1">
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

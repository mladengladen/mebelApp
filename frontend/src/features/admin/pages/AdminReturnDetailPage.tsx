import { type FormEvent, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatStoreDateTime } from '../../../lib/formatStoreDateTime'
import {
  getAdminReturn,
  updateAdminReturnStatus,
  type AdminReturnDetail,
} from '../api/adminReturnsApi'

export function AdminReturnDetailPage() {
  const { id } = useParams()
  const returnId = Number(id)
  const { t, i18n } = useTranslation('admin')
  const { authFetch } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [detail, setDetail] = useState<AdminReturnDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState(1)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!Number.isFinite(returnId) || returnId <= 0) {
      setLoading(false)
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const d = await getAdminReturn(returnId, authFetch)
        if (!cancelled) {
          setDetail(d)
          setStatus(d.status)
          setNote(d.adminNote ?? '')
        }
      } catch {
        if (!cancelled) setError(t('errors.returnsLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [returnId, authFetch, t])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!detail) return
    setSaving(true)
    setError(null)
    try {
      const updated = await updateAdminReturnStatus(
        detail.id,
        { status, adminNote: note.trim() || null },
        authFetch,
      )
      setDetail(updated)
      setNote(updated.adminNote ?? '')
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="space-y-2">
        <Link to="/admin/returns" className="text-sm text-[var(--color-accent)]">
          ← {t('returnsTitle')}
        </Link>
        <p className="text-[var(--color-danger)]">{error ?? t('errors.NotFound')}</p>
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin/returns" className="text-sm text-[var(--color-accent)]">
          ← {t('returnsTitle')}
        </Link>
        <h1 className="text-2xl font-semibold">
          {t('returnDetailTitle')} #{detail.id}
        </h1>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[var(--color-text-muted)]">{t('ordersTitle')}</dt>
          <dd className="font-medium">{detail.orderNumber}</dd>
        </div>
        <div>
          <dt className="text-[var(--color-text-muted)]">{t('customerFilter')}</dt>
          <dd className="font-medium">
            {detail.customerName} · {detail.customerEmail}
          </dd>
        </div>
        <div>
          <dt className="text-[var(--color-text-muted)]">{t('articlesNav')}</dt>
          <dd className="font-medium">
            {detail.articleName} {detail.sku ? `(${detail.sku})` : ''} × {detail.quantity}
          </dd>
        </div>
        <div>
          <dt className="text-[var(--color-text-muted)]">{t('fromDate')}</dt>
          <dd>{formatStoreDateTime(detail.createdAt, locale)}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-[var(--color-text-muted)]">{t('returnReason')}</dt>
          <dd className="mt-1 whitespace-pre-wrap">{detail.reason}</dd>
        </div>
        {detail.imgUrl ? (
          <div className="sm:col-span-2">
            <dt className="text-[var(--color-text-muted)]">{t('returnImage')}</dt>
            <dd className="mt-2">
              <img src={detail.imgUrl} alt="" className="max-h-64 rounded object-contain" />
            </dd>
          </div>
        ) : null}
      </dl>

      <form className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-4" onSubmit={(e) => void onSubmit(e)}>
        <label className="block space-y-1 text-sm">
          <span>{t('returnStatus')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={status}
            onChange={(e) => setStatus(Number(e.target.value))}
          >
            <option value={1}>{t('returnStatusPending')}</option>
            <option value={2}>{t('returnStatusApproved')}</option>
            <option value={3}>{t('returnStatusRejected')}</option>
            <option value={4}>{t('returnStatusCompleted')}</option>
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('returnAdminNote')}</span>
          <textarea
            className="min-h-20 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1000}
          />
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <Button type="submit" disabled={saving}>
          {saving ? t('saving') : t('saveReturnStatus')}
        </Button>
      </form>
    </div>
  )
}

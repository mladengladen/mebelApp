import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  listAdminSettlements,
  updateAdminSettlement,
  type AdminSettlement,
} from '../api/adminSettlementsApi'

export function AdminSettlementsPage() {
  const { t } = useTranslation(['admin', 'common'])
  const { authFetch } = useAuth()
  const [items, setItems] = useState<AdminSettlement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [feeDraft, setFeeDraft] = useState('')
  const [activeDraft, setActiveDraft] = useState(true)
  const [saving, setSaving] = useState(false)

  async function reload() {
    setItems(await listAdminSettlements(authFetch))
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await listAdminSettlements(authFetch)
        if (!cancelled) setItems(data)
      } catch {
        if (!cancelled) setError(t('admin:errors.settlementsLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authFetch, t])

  function startEdit(item: AdminSettlement) {
    setEditingId(item.id)
    setFeeDraft(item.deliveryFee == null ? '' : String(item.deliveryFee))
    setActiveDraft(item.isActive)
    setError(null)
  }

  async function onSave(e: FormEvent) {
    e.preventDefault()
    if (editingId == null) return
    setSaving(true)
    setError(null)
    try {
      await updateAdminSettlement(
        editingId,
        { isActive: activeDraft, deliveryFee: feeDraft.trim() === '' ? null : feeDraft.trim() },
        authFetch,
      )
      await reload()
      setEditingId(null)
    } catch {
      setError(t('admin:errors.generic'))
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

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin" className="text-sm text-[var(--color-accent)]">
          ← {t('admin:adminHome')}
        </Link>
        <h1 className="text-2xl font-semibold">{t('admin:settlementsTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('admin:settlementsHint')}</p>
      </div>

      {error ? (
        <p className="text-sm text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}

      <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
        {items.map((item) => (
          <li key={item.id} className="space-y-3 px-4 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="font-medium">{item.name}</p>
                {item.municipality ? (
                  <p className="text-sm text-[var(--color-text-muted)]">{item.municipality}</p>
                ) : null}
              </div>
              <p className="text-sm tabular-nums text-[var(--color-text-muted)]">
                {item.deliveryFee == null
                  ? t('admin:settlementFeeGlobal')
                  : t('admin:settlementFeeValue', { fee: item.deliveryFee })}
                {!item.isActive ? ` · ${t('admin:badgeInactive')}` : null}
              </p>
            </div>

            {editingId === item.id ? (
              <form className="space-y-3" onSubmit={(e) => void onSave(e)}>
                <label className="block space-y-1 text-sm">
                  <span>{t('admin:settlementDeliveryFee')}</span>
                  <Input
                    value={feeDraft}
                    onChange={(e) => setFeeDraft(e.target.value)}
                    inputMode="decimal"
                    placeholder={t('admin:settlementFeeGlobal')}
                  />
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {t('admin:settlementDeliveryFeeHint')}
                  </span>
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="min-h-5 min-w-5"
                    checked={activeDraft}
                    onChange={(e) => setActiveDraft(e.target.checked)}
                  />
                  {t('admin:settlementActive')}
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={saving}>
                    {saving ? t('admin:saving') : t('admin:save')}
                  </Button>
                  <Button type="button" variant="ghost" disabled={saving} onClick={() => setEditingId(null)}>
                    {t('common:close')}
                  </Button>
                </div>
              </form>
            ) : (
              <Button type="button" variant="ghost" onClick={() => startEdit(item)}>
                {t('admin:edit')}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

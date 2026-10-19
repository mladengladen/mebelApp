import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { getAdminSettings, updateAdminSettings, type AdminSettings } from '../api/adminSettingsApi'

const empty: AdminSettings = {
  deliveryFee: '0',
  freeDeliveryThreshold: '0',
  minimumOrderAmount: '0',
  vatRatePercent: '0',
  cancellationWindowMinutes: 60,
  returnWindowDays: 14,
  guestSessionDays: 7,
  paymentTimeoutMinutes: 30,
  allowDeletedSlugReuse: true,
  lowStockThreshold: 5,
  allowStorePickup: true,
  sellerCompanyName: '',
  sellerTaxNumber: '',
  sellerAddress: '',
  storeAddress: '',
  contactEmail: '',
  contactPhone: '',
}

export function AdminSettingsPage() {
  const { t } = useTranslation(['admin', 'common'])
  const { authFetch } = useAuth()
  const [form, setForm] = useState<AdminSettings>(empty)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await getAdminSettings(authFetch)
        if (!cancelled) setForm(data)
      } catch {
        if (!cancelled) setError(t('admin:errors.loadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // Load once when authFetch is ready — do not re-fetch on i18n `t` identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [authFetch])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      await updateAdminSettings(form, authFetch)
      // Reload from GET so the form always mirrors persisted DB values.
      const confirmed = await getAdminSettings(authFetch)
      setForm(confirmed)
      setSaved(true)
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
    <div className="animate-fade-up mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin" className="text-sm text-[var(--color-accent)]">
          ← {t('admin:adminHome')}
        </Link>
        <h1 className="text-2xl font-semibold">{t('admin:settingsTitle')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('admin:settingsHint')}</p>
      </div>

      <form className="space-y-8" onSubmit={(e) => void onSubmit(e)}>
        <fieldset className="space-y-4">
          <legend className="font-medium">{t('admin:sectionOrders')}</legend>

          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 min-h-5 min-w-5"
              checked={form.allowStorePickup}
              onChange={(e) => setForm({ ...form, allowStorePickup: e.target.checked })}
            />
            <span>
              <span className="font-medium">{t('admin:allowStorePickup')}</span>
              <span className="mt-1 block text-[var(--color-text-muted)]">{t('admin:allowStorePickupHint')}</span>
            </span>
          </label>

          <label className="block space-y-1 text-sm">
            <span>{t('admin:cancellationWindowMinutes')}</span>
            <Input
              type="number"
              min={0}
              required
              value={form.cancellationWindowMinutes}
              onChange={(e) => setForm({ ...form, cancellationWindowMinutes: Number(e.target.value) })}
            />
            <span className="text-xs text-[var(--color-text-muted)]">{t('admin:cancellationWindowHint')}</span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1 text-sm">
              <span>{t('admin:deliveryFee')}</span>
              <Input
                required
                inputMode="decimal"
                value={form.deliveryFee}
                onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t('admin:freeDeliveryThreshold')}</span>
              <Input
                required
                inputMode="decimal"
                value={form.freeDeliveryThreshold}
                onChange={(e) => setForm({ ...form, freeDeliveryThreshold: e.target.value })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t('admin:minimumOrderAmount')}</span>
              <Input
                required
                inputMode="decimal"
                value={form.minimumOrderAmount}
                onChange={(e) => setForm({ ...form, minimumOrderAmount: e.target.value })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t('admin:vatRatePercent')}</span>
              <Input
                required
                inputMode="decimal"
                value={form.vatRatePercent}
                onChange={(e) => setForm({ ...form, vatRatePercent: e.target.value })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t('admin:returnWindowDays')}</span>
              <Input
                type="number"
                min={0}
                required
                value={form.returnWindowDays}
                onChange={(e) => setForm({ ...form, returnWindowDays: Number(e.target.value) })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t('admin:guestSessionDays')}</span>
              <Input
                type="number"
                min={1}
                required
                value={form.guestSessionDays}
                onChange={(e) => setForm({ ...form, guestSessionDays: Number(e.target.value) })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t('admin:paymentTimeoutMinutes')}</span>
              <Input
                type="number"
                min={1}
                required
                value={form.paymentTimeoutMinutes}
                onChange={(e) => setForm({ ...form, paymentTimeoutMinutes: Number(e.target.value) })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{t('admin:lowStockThreshold')}</span>
              <Input
                type="number"
                min={0}
                required
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })}
              />
            </label>
          </div>

          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="min-h-5 min-w-5"
              checked={form.allowDeletedSlugReuse}
              onChange={(e) => setForm({ ...form, allowDeletedSlugReuse: e.target.checked })}
            />
            {t('admin:allowDeletedSlugReuse')}
          </label>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="font-medium">{t('admin:sectionStore')}</legend>
          <label className="block space-y-1 text-sm">
            <span>{t('admin:sellerCompanyName')}</span>
            <Input
              value={form.sellerCompanyName}
              onChange={(e) => setForm({ ...form, sellerCompanyName: e.target.value })}
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('admin:sellerTaxNumber')}</span>
            <Input value={form.sellerTaxNumber} onChange={(e) => setForm({ ...form, sellerTaxNumber: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('admin:sellerAddress')}</span>
            <Input value={form.sellerAddress} onChange={(e) => setForm({ ...form, sellerAddress: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('admin:storeAddress')}</span>
            <Input value={form.storeAddress} onChange={(e) => setForm({ ...form, storeAddress: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('admin:contactEmail')}</span>
            <Input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('admin:contactPhone')}</span>
            <Input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
          </label>
        </fieldset>

        {error ? (
          <p className="text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p className="text-sm text-[var(--color-text-muted)]" role="status">
            {t('admin:saved')}
          </p>
        ) : null}

        <Button type="submit" disabled={saving}>
          {saving ? t('admin:saving') : t('admin:save')}
        </Button>
      </form>
    </div>
  )
}

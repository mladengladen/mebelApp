import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Icon } from '../../../components/ui/Icon'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { Toast, type ToastMessage } from '../../../components/ui/Toast'
import { useAuth } from '../../../lib/auth/AuthContext'
import { formatMKD } from '../../../lib/formatMKD'
import {
  createAdminSettlement,
  listAdminSettlements,
  updateAdminSettlement,
  type AdminSettlement,
} from '../api/adminSettlementsApi'
import { AdminListToolbar } from '../components/AdminListToolbar'
import { AdminPage } from '../components/AdminPage'
import { StatusSwitch } from '../components/StatusSwitch'
import '../components/adminOps.css'

type StatusFilter = 'all' | 'active' | 'inactive'

const emptyForm = { name: '', municipality: '', deliveryFee: '', isActive: true }

export function AdminSettlementsPage() {
  const { t, i18n } = useTranslation('admin')
  const { authFetch } = useAuth()
  const locale = i18n.language.startsWith('mk') ? 'mk' : 'en'
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [items, setItems] = useState<AdminSettlement[]>([])
  const [allCount, setAllCount] = useState(0)
  const [activeCount, setActiveCount] = useState(0)
  const [inactiveCount, setInactiveCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [editing, setEditing] = useState<AdminSettlement | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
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

  const onSearchChange = useCallback((value: string) => {
    setSearch(value.trim())
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listAdminSettlements(
        {
          search: search || undefined,
          isActive: statusFilter === 'all' ? undefined : statusFilter === 'active',
        },
        authFetch,
      )
      setItems(res.items)
      setAllCount(res.allCount)
      setActiveCount(res.activeCount)
      setInactiveCount(res.inactiveCount)
      setError(null)
    } catch {
      setError(t('errors.settlementsLoadFailed'))
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, authFetch, t])

  useEffect(() => {
    void load()
  }, [load])

  function resetForm() {
    setEditing(null)
    setForm(emptyForm)
    setFieldErrors({})
    setFormError(null)
    window.setTimeout(() => document.getElementById('settlement-name')?.focus(), 0)
  }

  function startEdit(s: AdminSettlement) {
    setEditing(s)
    setForm({
      name: s.name,
      municipality: s.municipality ?? '',
      deliveryFee: s.deliveryFee == null ? '' : String(s.deliveryFee),
      isActive: s.isActive,
    })
    setFieldErrors({})
    setFormError(null)
    window.setTimeout(() => document.getElementById('settlement-name')?.focus(), 0)
  }

  function feePayload(raw: string): string | null {
    const v = raw.trim()
    return v === '' ? null : v
  }

  async function onToggleActive(s: AdminSettlement, next: boolean) {
    const prev = s.isActive
    setItems((list) => list.map((x) => (x.id === s.id ? { ...x, isActive: next } : x)))
    setActiveCount((c) => c + (next ? 1 : -1))
    setInactiveCount((c) => c + (next ? -1 : 1))
    setBusyId(s.id)
    try {
      await updateAdminSettlement(
        s.id,
        {
          isActive: next,
          deliveryFee: s.deliveryFee == null ? null : String(s.deliveryFee),
        },
        authFetch,
      )
      if (statusFilter !== 'all') {
        setItems((list) => list.filter((x) => x.isActive === (statusFilter === 'active')))
      }
    } catch {
      setItems((list) => list.map((x) => (x.id === s.id ? { ...x, isActive: prev } : x)))
      setActiveCount((c) => c + (prev ? 1 : -1))
      setInactiveCount((c) => c + (prev ? -1 : 1))
      showToast({ kind: 'error', text: t('errors.settlementActiveToggleFailed') })
    } finally {
      setBusyId(null)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!form.name.trim()) errs.name = t('settlementNameRequired')
    if (form.deliveryFee.trim()) {
      const n = Number(form.deliveryFee)
      if (!Number.isFinite(n) || n < 0) errs.deliveryFee = t('settlementFeeInvalid')
    }
    setFieldErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    setFormError(null)
    try {
      if (editing) {
        const updated = await updateAdminSettlement(
          editing.id,
          {
            name: form.name.trim(),
            municipality: form.municipality.trim() || null,
            isActive: form.isActive,
            deliveryFee: feePayload(form.deliveryFee),
          },
          authFetch,
        )
        setItems((list) => list.map((x) => (x.id === updated.id ? updated : x)))
        showToast({ kind: 'success', text: t('settlementSaved') })
      } else {
        const created = await createAdminSettlement(
          {
            name: form.name.trim(),
            municipality: form.municipality.trim() || null,
            isActive: form.isActive,
            deliveryFee: feePayload(form.deliveryFee),
          },
          authFetch,
        )
        setItems((list) => [created, ...list.filter((x) => x.id !== created.id)])
        setAllCount((c) => c + 1)
        if (created.isActive) setActiveCount((c) => c + 1)
        else setInactiveCount((c) => c + 1)
        showToast({ kind: 'success', text: t('settlementCreated') })
      }
      resetForm()
      void load()
    } catch (err) {
      const code = (err as { code?: string }).code
      setFormError(
        t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminPage title={t('settlementsTitle')} description={t('settlementsHint')}>
      <div className="admin-ops admin-split">
        <div className="min-w-0 space-y-4">
          <AdminListToolbar
            search={search}
            onSearchChange={onSearchChange}
            placeholder={t('searchSettlements')}
            chips={[
              {
                id: 'all',
                label: t('filterAll'),
                count: allCount,
                active: statusFilter === 'all',
                onSelect: () => setStatusFilter('all'),
              },
              {
                id: 'active',
                label: t('filterActive'),
                count: activeCount,
                active: statusFilter === 'active',
                onSelect: () => setStatusFilter('active'),
              },
              {
                id: 'inactive',
                label: t('filterInactive'),
                count: inactiveCount,
                active: statusFilter === 'inactive',
                onSelect: () => setStatusFilter('inactive'),
              },
            ]}
          />

          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : error ? (
            <p className="text-sm text-[var(--color-danger)]" role="alert">
              {error}
            </p>
          ) : items.length === 0 ? (
            <EmptyState title={t('settlementsEmpty')} description={t('settlementsEmptyHint')} />
          ) : (
            <div className="admin-flex-list">
              <div className="admin-flex-list__head">
                <span className="admin-flex-list__grow">{t('settlementColumn')}</span>
                <span className="admin-flex-list__fee">{t('settlementFeeColumn')}</span>
                <span className="admin-flex-list__status">{t('userStatus')}</span>
                <span className="w-11" aria-hidden />
              </div>
              {items.map((s) => (
                <div key={s.id} className="admin-flex-list__row">
                  <div className="admin-flex-list__grow flex items-center gap-3">
                    <span className="admin-pin" aria-hidden>
                      <Icon name="pin" size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold text-[#1c1a17]">{s.name}</p>
                      {s.municipality ? (
                        <p className="truncate text-[13px] text-[#6b6358]">{s.municipality}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="admin-flex-list__fee">
                    {s.deliveryFee == null ? (
                      <span className="admin-global-pill">{t('settlementFeeGlobal')}</span>
                    ) : (
                      <span className="font-semibold tabular-nums">{formatMKD(s.deliveryFee, locale)}</span>
                    )}
                  </div>
                  <div className="admin-flex-list__status">
                    <StatusSwitch
                      checked={s.isActive}
                      disabled={busyId === s.id}
                      ariaLabel={t('settlementActiveAria', { name: s.name })}
                      activeLabel={t('active')}
                      inactiveLabel={t('inactive')}
                      onChange={(next) => void onToggleActive(s, next)}
                    />
                  </div>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    title={t('edit')}
                    aria-label={t('settlementEditAria', { name: s.name })}
                    onClick={() => startEdit(s)}
                  >
                    <Icon name="pencil" size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <form className="admin-side-card" onSubmit={(e) => void onSubmit(e)}>
          <div className="mb-1 flex items-start justify-between gap-2">
            <h2 className="admin-side-card__title">
              {editing ? t('editSettlement') : t('newSettlement')}
            </h2>
          </div>
          <p className="admin-side-card__hint">
            {editing ? t('editSettlementHint') : t('newSettlementHint')}
          </p>

          <label className="admin-side-card__field">
            <span>{t('settlementName')}</span>
            <Input
              id="settlement-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t('settlementNamePlaceholder')}
              required
            />
            {fieldErrors.name ? <p className="admin-side-card__error">{fieldErrors.name}</p> : null}
          </label>

          <label className="admin-side-card__field">
            <span>{t('settlementArea')}</span>
            <Input
              value={form.municipality}
              onChange={(e) => setForm((f) => ({ ...f, municipality: e.target.value }))}
              placeholder={t('settlementAreaPlaceholder')}
            />
          </label>

          <label className="admin-side-card__field">
            <span>{t('settlementDeliveryFee')}</span>
            <Input
              type="number"
              min={0}
              step="1"
              value={form.deliveryFee}
              onChange={(e) => setForm((f) => ({ ...f, deliveryFee: e.target.value }))}
              placeholder={t('settlementFeePlaceholder')}
            />
            <span className="text-xs text-[#8a8379]">{t('settlementDeliveryFeeHint')}</span>
            {fieldErrors.deliveryFee ? (
              <p className="admin-side-card__error">{fieldErrors.deliveryFee}</p>
            ) : null}
          </label>

          <div className="mb-2">
            <StatusSwitch
              checked={form.isActive}
              ariaLabel={t('settlementActive')}
              activeLabel={editing ? t('active') : t('settlementActiveOnCreate')}
              inactiveLabel={t('inactive')}
              onChange={(next) => setForm((f) => ({ ...f, isActive: next }))}
            />
          </div>

          {formError ? (
            <p className="admin-side-card__error mb-2" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="admin-side-card__actions">
            <Button type="submit" className="admin-primary-btn" disabled={saving}>
              {saving ? t('saving') : editing ? t('save') : t('addSettlement')}
            </Button>
            <Button type="button" variant="secondary" className="h-11" disabled={saving} onClick={resetForm}>
              {editing ? t('cancelEdit') : t('clearFilters')}
            </Button>
          </div>
        </form>
      </div>
      <Toast toast={toast} />
    </AdminPage>
  )
}

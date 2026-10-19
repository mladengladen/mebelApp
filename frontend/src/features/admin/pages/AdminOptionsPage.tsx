import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createOption,
  deleteOption,
  listOptions,
  updateOption,
  type AdminOption,
  type UpsertOption,
} from '../api/adminCatalogApi'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'

type Kind = 'Colors' | 'Sizes' | 'Angles'

const emptyForm = (kind: Kind): UpsertOption => ({
  nameMk: '',
  nameEn: '',
  hexCode: kind === 'Colors' ? '#CCCCCC' : undefined,
  sortOrder: 0,
  isActive: true,
})

export function AdminOptionsPage({ kind }: { kind: Kind }) {
  const { t } = useTranslation(['admin', 'common'])
  const { authFetch } = useAuth()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()
  const [items, setItems] = useState<AdminOption[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<UpsertOption>(emptyForm(kind))

  const titleKey =
    kind === 'Colors' ? 'colorsTitle' : kind === 'Sizes' ? 'sizesTitle' : 'anglesTitle'

  async function reload() {
    setItems(await listOptions(kind, authFetch))
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await listOptions(kind, authFetch)
        if (!cancelled) setItems(data)
      } catch {
        if (!cancelled) setError(t('admin:errors.catalogLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authFetch, kind, t])

  function startEdit(item: AdminOption) {
    setEditingId(item.id)
    setForm({
      nameMk: item.nameMk,
      nameEn: item.nameEn ?? '',
      hexCode: item.hexCode ?? '',
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    })
    setError(null)
  }

  function startCreate() {
    setEditingId(null)
    setForm(emptyForm(kind))
    setError(null)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const body: UpsertOption = {
        ...form,
        nameEn: form.nameEn?.trim() || null,
        hexCode: kind === 'Colors' ? form.hexCode || null : null,
      }
      if (editingId == null) await createOption(kind, body, authFetch)
      else await updateOption(kind, editingId, body, authFetch)
      await reload()
      startCreate()
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`admin:errors.${code ?? 'generic'}`, { defaultValue: t('admin:errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(item: AdminOption) {
    if (item.inUse) {
      setError(t('admin:errors.OptionInUse'))
      return
    }
    if (!window.confirm(t('admin:confirmDeleteOption'))) return
    setSaving(true)
    try {
      await deleteOption(kind, item.id, authFetch)
      await reload()
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`admin:errors.${code ?? 'generic'}`, { defaultValue: t('admin:errors.generic') }))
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
        <h1 className="text-2xl font-semibold">{t(`admin:${titleKey}`)}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('admin:optionsHint')}</p>
      </div>

      <form
        className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-4"
        onSubmit={(e) => void onSubmit(e)}
      >
        <h2 className="font-medium">{editingId == null ? t('admin:createOption') : t('admin:editOption')}</h2>
        <label className="block space-y-1 text-sm">
          <span>{t('admin:nameMk')}</span>
          <Input
            value={form.nameMk}
            onChange={(e) => setForm({ ...form, nameMk: e.target.value })}
            onBlur={() => void onMkBlur(form.nameMk, form.nameEn ?? '', (v) => setForm((f) => ({ ...f, nameEn: v })))}
            required
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('admin:nameEn')}</span>
          <Input value={form.nameEn ?? ''} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
        </label>
        {translating ? <p className="text-xs text-[var(--color-text-muted)]">{t('admin:translating')}</p> : null}
        {translateNote ? <p className="text-xs text-[var(--color-warning,var(--color-text-muted))]">{t('admin:translateUnavailable')}</p> : null}
        {kind === 'Colors' ? (
          <label className="block space-y-1 text-sm">
            <span>{t('admin:hexCode')}</span>
            <Input
              value={form.hexCode ?? ''}
              onChange={(e) => setForm({ ...form, hexCode: e.target.value })}
              placeholder="#AABBCC"
            />
          </label>
        ) : null}
        <label className="block space-y-1 text-sm">
          <span>{t('admin:sortOrder')}</span>
          <Input
            type="number"
            value={String(form.sortOrder)}
            onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
          />
          {t('admin:isActive')}
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? t('admin:saving') : t('admin:save')}
          </Button>
          {editingId != null ? (
            <Button type="button" variant="secondary" onClick={startCreate}>
              {t('admin:cancelEdit')}
            </Button>
          ) : null}
        </div>
      </form>

      <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            {kind === 'Colors' && item.hexCode ? (
              <span
                className="inline-block size-6 rounded-full border border-[var(--color-border)]"
                style={{ backgroundColor: item.hexCode }}
                aria-hidden
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {item.nameMk}
                {item.nameEn ? <span className="text-[var(--color-text-muted)]"> / {item.nameEn}</span> : null}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                #{item.sortOrder} · {item.isActive ? t('admin:active') : t('admin:inactive')}
                {item.inUse ? ` · ${t('admin:inUse')}` : ''}
              </p>
            </div>
            <Button type="button" variant="secondary" onClick={() => startEdit(item)}>
              {t('admin:edit')}
            </Button>
            <Button type="button" variant="ghost" disabled={item.inUse || saving} onClick={() => void onDelete(item)}>
              {t('admin:delete')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AdminColorsPage() {
  return <AdminOptionsPage kind="Colors" />
}
export function AdminSizesPage() {
  return <AdminOptionsPage kind="Sizes" />
}
export function AdminAnglesPage() {
  return <AdminOptionsPage kind="Angles" />
}

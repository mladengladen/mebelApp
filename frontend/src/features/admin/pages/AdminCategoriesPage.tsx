import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  type AdminCategory,
  type UpsertCategory,
} from '../api/adminCatalogApi'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'

const empty: UpsertCategory = { name: '', nameEn: '', slug: '', parentId: null, sortOrder: 0, isActive: true }

export function AdminCategoriesPage() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()
  const [items, setItems] = useState<AdminCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<UpsertCategory>(empty)

  const roots = items.filter((c) => c.parentId == null)

  async function reload() {
    setItems(await listCategories(authFetch))
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await listCategories(authFetch)
        if (!cancelled) setItems(data)
      } catch {
        if (!cancelled) setError(t('errors.catalogLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authFetch, t])

  function startEdit(c: AdminCategory) {
    setEditingId(c.id)
    setForm({
      name: c.name,
      nameEn: c.nameEn ?? '',
      slug: c.slug,
      parentId: c.parentId,
      sortOrder: c.sortOrder,
      isActive: c.isActive,
    })
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const body: UpsertCategory = {
        ...form,
        nameEn: form.nameEn?.trim() || null,
        slug: form.slug?.trim() || null,
        parentId: form.parentId || null,
      }
      if (editingId == null) await createCategory(body, authFetch)
      else await updateCategory(editingId, body, authFetch)
      await reload()
      setEditingId(null)
      setForm(empty)
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(c: AdminCategory) {
    if (c.articleCount > 0 || c.childCount > 0) {
      setError(t('errors.CategoryInUse'))
      return
    }
    if (!window.confirm(t('confirmDeleteCategory'))) return
    setSaving(true)
    try {
      await deleteCategory(c.id, authFetch)
      await reload()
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

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <div className="space-y-1">
        <Link to="/admin" className="text-sm text-[var(--color-accent)]">
          ← {t('adminHome')}
        </Link>
        <h1 className="text-2xl font-semibold">{t('categoriesTitle')}</h1>
      </div>

      <form className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-4" onSubmit={(e) => void onSubmit(e)}>
        <h2 className="font-medium">{editingId == null ? t('createCategory') : t('editCategory')}</h2>
        <label className="block space-y-1 text-sm">
          <span>{t('nameMk')}</span>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            onBlur={() => void onMkBlur(form.name, form.nameEn ?? '', (v) => setForm((f) => ({ ...f, nameEn: v })))}
            required
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('nameEn')}</span>
          <Input value={form.nameEn ?? ''} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
        </label>
        {translating ? <p className="text-xs text-[var(--color-text-muted)]">{t('translating')}</p> : null}
        {translateNote ? <p className="text-xs text-[var(--color-text-muted)]">{t('translateUnavailable')}</p> : null}
        <label className="block space-y-1 text-sm">
          <span>{t('slug')}</span>
          <Input value={form.slug ?? ''} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('parentCategory')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={form.parentId ?? ''}
            onChange={(e) => setForm({ ...form, parentId: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">{t('noParent')}</option>
            {roots
              .filter((r) => r.id !== editingId)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('sortOrder')}</span>
          <Input
            type="number"
            value={String(form.sortOrder)}
            onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          {t('isActive')}
        </label>
        {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? t('saving') : t('save')}
          </Button>
          {editingId != null ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setEditingId(null)
                setForm(empty)
              }}
            >
              {t('cancelEdit')}
            </Button>
          ) : null}
        </div>
      </form>

      <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
        {items.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {c.parentId ? '↳ ' : ''}
                {c.name}
                {c.nameEn ? <span className="text-[var(--color-text-muted)]"> / {c.nameEn}</span> : null}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {c.slug} · {c.isActive ? t('active') : t('inactive')} · {c.articleCount} art · {c.childCount} child
              </p>
            </div>
            <Button type="button" variant="secondary" onClick={() => startEdit(c)}>
              {t('edit')}
            </Button>
            <Button type="button" variant="ghost" disabled={saving} onClick={() => void onDelete(c)}>
              {t('delete')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BilingualField } from '../../../components/ui/BilingualField'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { Input } from '../../../components/ui/Input'
import { SearchableSelect } from '../../../components/ui/SearchableSelect'
import { SortableList } from '../../../components/ui/SortableList'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  createCategory,
  deleteCategory,
  listCategories,
  reorderCategories,
  updateCategory,
  type AdminCategory,
  type UpsertCategory,
} from '../api/adminCatalogApi'
import { errorCodeOf, fieldOfErrorCode, useDuplicateCheck } from '../hooks/useDuplicateCheck'
import { useTranslateOnBlur } from '../hooks/useTranslateOnBlur'
import { AdminPage } from '../components/AdminPage'
import { CatalogFormCard } from '../components/CatalogFormCard'
import { StickyFormBar } from '../components/StickyFormBar'
import '../components/catalogFormShell.css'

/** Stands for the category being created / edited inside the sibling order. */
const SELF = -1

const byOrder = (a: AdminCategory, b: AdminCategory) => a.sortOrder - b.sortOrder || a.id - b.id

/**
 * Sibling order for `parentId`. An existing category keeps its place while it stays under the
 * same parent; a new one (or one moved to another parent) starts last.
 */
function buildOrder(all: AdminCategory[], parentId: number | null, self: AdminCategory | null): number[] {
  const siblings = all.filter((c) => (c.parentId ?? null) === parentId).sort(byOrder)
  if (self && (self.parentId ?? null) === parentId) return siblings.map((c) => (c.id === self.id ? SELF : c.id))
  return [...siblings.filter((c) => c.id !== self?.id).map((c) => c.id), SELF]
}

/** Create / edit one category; drag the sibling list to place it among the categories next to it. */
export function AdminCategoryEditPage() {
  const { id } = useParams()
  const isNew = id === 'new' || !id
  const categoryId = isNew ? null : Number(id)
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const { onMkBlur, translating, translateNote } = useTranslateOnBlur()
  const duplicate = useDuplicateCheck('Categories')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [slugError, setSlugError] = useState<string | null>(null)
  const [all, setAll] = useState<AdminCategory[]>([])
  const [form, setForm] = useState<UpsertCategory>({ name: '', nameEn: '', slug: '', parentId: null, isActive: true })
  const [order, setOrder] = useState<number[]>([SELF])
  const [baseline, setBaseline] = useState<number[]>([SELF])

  const self = useMemo(() => all.find((c) => c.id === categoryId) ?? null, [all, categoryId])
  const hasChildren = (self?.childCount ?? 0) > 0

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await listCategories(authFetch)
        if (cancelled) return
        setAll(list)
        const current = categoryId != null ? (list.find((c) => c.id === categoryId) ?? null) : null
        if (current) {
          setForm({ name: current.name, nameEn: current.nameEn ?? '', slug: current.slug, parentId: current.parentId, isActive: current.isActive })
          const initial = buildOrder(list, current.parentId, current)
          setOrder(initial)
          setBaseline(initial)
        } else {
          const initial = buildOrder(list, null, null)
          setOrder(initial)
          setBaseline(initial)
          if (categoryId != null) setError(t('errors.NotFound'))
        }
      } catch {
        if (!cancelled) setError(t('errors.catalogLoadFailed'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [authFetch, categoryId, t])

  const parentOptions = all
    .filter((c) => c.parentId == null && c.id !== categoryId)
    .sort(byOrder)
    .map((c) => ({ value: c.id, labelMk: c.name, labelEn: c.nameEn }))

  function onParentChange(parentId: number | null) {
    setForm((f) => ({ ...f, parentId }))
    const next = buildOrder(all, parentId, self)
    setOrder(next)
    setBaseline(next)
  }

  const nameOf = (key: number) => (key === SELF ? null : all.find((c) => c.id === key)?.name ?? `#${key}`)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaved(false)
    if (!form.name.trim()) {
      setNameError(t('errors.NameRequired'))
      return
    }
    setSaving(true)
    try {
      const body: UpsertCategory = {
        ...form,
        name: form.name.trim(),
        nameEn: form.nameEn?.trim() || null,
        slug: form.slug?.trim() || null,
        parentId: form.parentId || null,
      }
      const result = categoryId == null ? await createCategory(body, authFetch) : await updateCategory(categoryId, body, authFetch)
      // The server puts a new (or moved) category last; send the order only when the admin changed it.
      const changed = order.some((key, i) => key !== baseline[i])
      if (changed && order.length > 1) {
        await reorderCategories(
          body.parentId ?? null,
          order.map((key) => (key === SELF ? result.id : key)),
          authFetch,
        )
      }
      if (categoryId == null) {
        navigate('/admin/categories', { replace: true })
        return
      }
      const fresh = await listCategories(authFetch)
      setAll(fresh)
      const current = fresh.find((c) => c.id === categoryId) ?? null
      const initial = buildOrder(fresh, body.parentId ?? null, current)
      setOrder(initial)
      setBaseline(initial)
      setSaved(true)
    } catch (err) {
      const code = errorCodeOf(err)
      const field = fieldOfErrorCode(code)
      if (field === 'name') setNameError(duplicate.message('name'))
      else if (field === 'slug') setSlugError(duplicate.message('slug'))
      else setError(t(`errors.${code ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    if (categoryId == null || !self) return
    if (self.articleCount > 0 || self.childCount > 0) {
      setError(t('errors.CategoryInUse'))
      return
    }
    if (!window.confirm(t('confirmDeleteCategory'))) return
    setSaving(true)
    try {
      await deleteCategory(categoryId, authFetch)
      navigate('/admin/categories')
    } catch (err) {
      setError(t(`errors.${errorCodeOf(err) ?? 'generic'}`, { defaultValue: t('errors.generic') }))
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
    <AdminPage
      back={{ to: '/admin/categories', label: t('categoriesTitle') }}
      title={isNew ? t('createCategory') : t('editCategory')}
      narrow
    >
      <form className="catalog-form space-y-0" onSubmit={(e) => void onSubmit(e)} noValidate>
        <CatalogFormCard title={t('articleBasics')}>
          <div className="space-y-5">
            <BilingualField
              label={t('name')}
              required
              mk={form.name}
              en={form.nameEn ?? ''}
              error={nameError}
              onMkChange={(v) => {
                setNameError(null)
                setForm((f) => ({ ...f, name: v }))
              }}
              onEnChange={(v) => setForm((f) => ({ ...f, nameEn: v }))}
              onMkBlur={() => {
                void onMkBlur(form.name, form.nameEn ?? '', (v) => setForm((f) => ({ ...f, nameEn: v })))
                void duplicate
                  .check('name', form.name, { excludeId: categoryId, parentId: form.parentId ?? null })
                  .then((msg) => msg && setNameError(msg))
              }}
            />
            {translating ? <p className="text-xs text-[var(--color-text-muted)]">{t('translating')}</p> : null}
            {translateNote ? <p className="text-xs text-[var(--color-text-muted)]">{t('translateUnavailable')}</p> : null}

            <FormField label={t('slug')} hint={t('slugHint')} error={slugError}>
              {(control) => (
                <Input
                  {...control}
                  value={form.slug ?? ''}
                  onChange={(e) => {
                    setSlugError(null)
                    setForm({ ...form, slug: e.target.value })
                  }}
                  onBlur={() =>
                    void duplicate.check('slug', form.slug ?? '', { excludeId: categoryId }).then((msg) => msg && setSlugError(msg))
                  }
                />
              )}
            </FormField>

            <div>
              <SearchableSelect
                label={t('parentCategory')}
                options={parentOptions}
                value={form.parentId ?? null}
                clearable
                disabled={hasChildren}
                placeholder={t('noParent')}
                onChange={onParentChange}
              />
              {hasChildren ? <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('parentLockedHint')}</p> : null}
            </div>

            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              {t('isActive')}
            </label>
          </div>
        </CatalogFormCard>

        <CatalogFormCard title={form.parentId ? t('siblingOrderSub') : t('siblingOrderMain')}>
          <p className="mb-3 text-xs text-[var(--color-text-muted)]">{t('reorderHint')}</p>
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)]">
            <SortableList
              label={t('siblingOrderMain')}
              items={order}
              getKey={(key) => key}
              disabled={saving}
              onReorder={setOrder}
              renderItem={(key) =>
                key === SELF ? (
                  <p className="flex min-h-11 items-center gap-2 py-2 pr-2 text-sm font-semibold">
                    {form.name.trim() || t('thisCategory')}
                    <span className="rounded-[var(--radius-full)] bg-[var(--color-accent)] px-2 py-0.5 text-[0.6875rem] font-semibold text-[var(--color-accent-contrast)]">
                      {isNew ? t('newBadge') : t('thisBadge')}
                    </span>
                  </p>
                ) : (
                  <p className="flex min-h-11 items-center py-2 pr-2 text-sm">{nameOf(key)}</p>
                )
              }
            />
          </div>
        </CatalogFormCard>

        {error ? (
          <p role="alert" className="mb-4 text-sm text-[var(--color-danger)]">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p role="status" className="mb-4 text-sm text-[var(--color-text-soft)]">
            {t('savedOk')}
          </p>
        ) : null}

        <StickyFormBar
          summary={form.name.trim() || t('thisCategory')}
          actions={
            <>
              <Button type="button" variant="secondary" disabled={saving} onClick={() => navigate('/admin/categories')}>
                {t('cancelEdit')}
              </Button>
              {!isNew ? (
                <Button type="button" variant="ghost" disabled={saving} onClick={() => void onDelete()}>
                  {t('delete')}
                </Button>
              ) : null}
              <Button type="submit" disabled={saving}>
                {saving ? t('saving') : t('save')}
              </Button>
            </>
          }
        />
      </form>
    </AdminPage>
  )
}

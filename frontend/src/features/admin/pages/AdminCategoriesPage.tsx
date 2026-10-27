import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Icon } from '../../../components/ui/Icon'
import { Input } from '../../../components/ui/Input'
import { SortableList } from '../../../components/ui/SortableList'
import { Spinner } from '../../../components/ui/Spinner'
import { matchesOption } from '../../../components/ui/searchableOptions'
import { useAuth } from '../../../lib/auth/AuthContext'
import { deleteCategory, listCategories, reorderCategories, type AdminCategory } from '../api/adminCatalogApi'
import { errorCodeOf } from '../hooks/useDuplicateCheck'

const byOrder = (a: AdminCategory, b: AdminCategory) => a.sortOrder - b.sortOrder || a.id - b.id

// Same columns for the header and every row (desktop); phones stack the details under the name.
// Numeric / status columns are centered so headers line up with the values.
const columns =
  'md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_6rem_6rem_6rem_auto] md:items-center md:gap-3'
const colCenter = 'hidden text-center tabular-nums md:block'

/** Category list: main categories with expandable subcategories, drag-to-reorder, search, Create. */
export function AdminCategoriesPage() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const [items, setItems] = useState<AdminCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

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

  const searching = search.trim().length > 0
  const childrenOf = useMemo(() => {
    const map = new Map<number, AdminCategory[]>()
    for (const c of items) {
      if (c.parentId != null) map.set(c.parentId, [...(map.get(c.parentId) ?? []), c])
    }
    map.forEach((list) => list.sort(byOrder))
    return map
  }, [items])

  const matches = useCallback(
    (c: AdminCategory) => matchesOption({ value: c.id, labelMk: c.name, labelEn: c.nameEn }, search),
    [search],
  )
  const roots = useMemo(() => {
    const all = items.filter((c) => c.parentId == null).sort(byOrder)
    if (!searching) return all
    // A main category stays when it or one of its subcategories matches.
    return all.filter((r) => matches(r) || (childrenOf.get(r.id) ?? []).some(matches))
  }, [items, childrenOf, matches, searching])

  const visibleChildren = (r: AdminCategory) => {
    const kids = childrenOf.get(r.id) ?? []
    return searching && !matches(r) ? kids.filter(matches) : kids
  }

  function toggle(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  /** Optimistic re-order among siblings, then saved through the reorder endpoint. */
  async function onReorder(parentId: number | null, next: AdminCategory[]) {
    const position = new Map(next.map((c, i) => [c.id, i]))
    setItems((prev) => prev.map((c) => (position.has(c.id) ? { ...c, sortOrder: position.get(c.id) ?? c.sortOrder } : c)))
    setBusy(true)
    setError(null)
    try {
      await reorderCategories(parentId, next.map((c) => c.id), authFetch)
    } catch (err) {
      setError(t(`errors.${errorCodeOf(err) ?? 'generic'}`, { defaultValue: t('errors.reorderFailed') }))
      await reload().catch(() => undefined)
    } finally {
      setBusy(false)
    }
  }

  async function onDelete(c: AdminCategory) {
    if (c.articleCount > 0 || c.childCount > 0) {
      setError(t('errors.CategoryInUse'))
      return
    }
    if (!window.confirm(t('confirmDeleteCategory'))) return
    setBusy(true)
    setError(null)
    try {
      await deleteCategory(c.id, authFetch)
      await reload()
    } catch (err) {
      setError(t(`errors.${errorCodeOf(err) ?? 'generic'}`, { defaultValue: t('errors.generic') }))
    } finally {
      setBusy(false)
    }
  }

  function row(c: AdminCategory, opts: { expandable: boolean; open: boolean; child: boolean }) {
    const subLabel = t('subcategoriesCount', { count: c.childCount })
    return (
      <div className={`${columns} flex flex-col gap-1 py-2 pr-2`}>
        <div className="flex min-w-0 items-center gap-1">
          {opts.expandable ? (
            <button
              type="button"
              aria-expanded={opts.open}
              aria-label={t(opts.open ? 'collapseSubcategories' : 'expandSubcategories', { name: c.name })}
              onClick={() => toggle(c.id)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] hover:bg-[var(--color-surface)]"
            >
              <Icon name="chevronDown" size={16} className={opts.open ? '' : '-rotate-90'} />
            </button>
          ) : (
            <span className={opts.child ? 'w-4 shrink-0' : 'w-11 shrink-0'} aria-hidden="true" />
          )}
          <Link to={`/admin/categories/${c.id}`} className="min-w-0 truncate font-medium text-[var(--color-accent)]">
            {c.name}
            {c.nameEn ? <span className="font-normal text-[var(--color-text-muted)]"> / {c.nameEn}</span> : null}
          </Link>
        </div>
        <span className="truncate pl-11 text-xs text-[var(--color-text-muted)] md:pl-0 md:text-sm">{c.slug}</span>
        <span className="pl-11 text-xs text-[var(--color-text-muted)] md:hidden">
          {subLabel} · {t('articlesCount', { count: c.articleCount })} · {c.isActive ? t('active') : t('inactive')}
        </span>
        <span className={colCenter} aria-label={subLabel}>
          {c.childCount}
        </span>
        <span className={colCenter}>{c.articleCount}</span>
        <span className="hidden text-center md:block">{c.isActive ? t('active') : t('inactive')}</span>
        <span className="flex gap-1 pl-11 md:pl-0">
          <Link
            to={`/admin/categories/${c.id}`}
            className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] px-3 text-sm hover:bg-[var(--color-surface)]"
          >
            {t('edit')}
          </Link>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void onDelete(c)}>
            {t('delete')}
          </Button>
        </span>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <Link to="/admin" className="text-sm text-[var(--color-accent)]">
            ← {t('adminHome')}
          </Link>
          <h1 className="text-2xl font-semibold">{t('categoriesTitle')}</h1>
          <p className="text-sm text-[var(--color-text-muted)]">{t('categoriesHint')}</p>
        </div>
        <Link
          to="/admin/categories/new"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-contrast)]"
        >
          {t('createCategory')}
        </Link>
      </div>

      <form role="search" className="max-w-sm" onSubmit={(e) => e.preventDefault()}>
        <label className="sr-only" htmlFor="category-search">
          {t('searchCategories')}
        </label>
        <Input id="category-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('searchCategories')} />
      </form>

      {error ? (
        <p role="alert" className="text-sm text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}
      {searching ? null : <p className="text-xs text-[var(--color-text-muted)]">{t('reorderHint')}</p>}

      {roots.length === 0 ? (
        <EmptyState title={t('categoriesEmpty')} description={t('categoriesEmptyHint')} />
      ) : (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)]">
          {/* Match SortableList row chrome: drag handle spacer + up/down button spacers. */}
          <div className="hidden items-center gap-1 bg-[var(--color-surface)] md:flex">
            <span className="size-11 shrink-0" aria-hidden="true" />
            <div className={`${columns} min-w-0 flex-1 py-2 pr-2 text-sm text-[var(--color-text-muted)]`}>
              <span>{t('name')}</span>
              <span>{t('slug')}</span>
              <span className="text-center">{t('subcategories')}</span>
              <span className="text-center">{t('articlesTitle')}</span>
              <span className="text-center">{t('isActive')}</span>
              <span className="sr-only">{t('actions')}</span>
            </div>
            <span className="size-11 shrink-0" aria-hidden="true" />
            <span className="size-11 shrink-0" aria-hidden="true" />
          </div>
          <SortableList
            label={t('categoriesTitle')}
            items={roots}
            getKey={(c) => c.id}
            disabled={busy || searching}
            onReorder={(next) => void onReorder(null, next)}
            renderItem={(c) => {
              const kids = visibleChildren(c)
              const open = expanded.has(c.id) || (searching && kids.length > 0)
              return (
                <div>
                  {row(c, { expandable: c.childCount > 0, open, child: false })}
                  {open && kids.length > 0 ? (
                    <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)] pl-6 md:pl-10">
                      <SortableList
                        label={t('subcategoriesOf', { name: c.name })}
                        items={kids}
                        getKey={(k) => k.id}
                        disabled={busy || searching}
                        onReorder={(next) => void onReorder(c.id, next)}
                        renderItem={(k) => row(k, { expandable: false, open: false, child: true })}
                      />
                    </div>
                  ) : null}
                </div>
              )
            }}
          />
        </div>
      )}
    </div>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { matchesOption } from '../../../components/ui/searchableOptions'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { useAuth } from '../../../lib/auth/AuthContext'
import { deleteCategory, listCategories, reorderCategories, type AdminCategory } from '../api/adminCatalogApi'
import { errorCodeOf } from '../hooks/useDuplicateCheck'
import { AdminPage } from '../components/AdminPage'
import {
  buildCategoryDragHandleProps,
  CategoriesTable,
  type CategoriesTableItem,
} from '../components/categories/CategoriesTable'

const byOrder = (a: AdminCategory, b: AdminCategory) => a.sortOrder - b.sortOrder || a.id - b.id

function moveIds(ids: number[], fromId: number, toId: number): number[] | null {
  const from = ids.indexOf(fromId)
  const to = ids.indexOf(toId)
  if (from < 0 || to < 0 || from === to) return null
  const next = [...ids]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

function toTableItem(c: AdminCategory, children: CategoriesTableItem[]): CategoriesTableItem {
  return {
    id: c.id,
    nameMk: c.name,
    nameEn: c.nameEn,
    slug: c.slug,
    articlesCount: c.articleCount,
    active: c.isActive,
    children,
  }
}

/** Category list: nested parents/children, drag + up/down reorder, search, Create. */
export function AdminCategoriesPage() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState<AdminCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [dragId, setDragId] = useState<number | null>(null)
  const [overId, setOverId] = useState<number | null>(null)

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
    return all.filter((r) => matches(r) || (childrenOf.get(r.id) ?? []).some(matches))
  }, [items, childrenOf, matches, searching])

  const visibleChildren = useCallback(
    (r: AdminCategory) => {
      const kids = childrenOf.get(r.id) ?? []
      return searching && !matches(r) ? kids.filter(matches) : kids
    },
    [childrenOf, matches, searching],
  )

  const tableCategories = useMemo(
    () =>
      roots.map((r) =>
        toTableItem(
          r,
          visibleChildren(r).map((k) => toTableItem(k, [])),
        ),
      ),
    [roots, visibleChildren],
  )

  const byId = useMemo(() => new Map(items.map((c) => [c.id, c])), [items])

  async function applyReorder(parentId: number | null, orderedIds: number[]) {
    const position = new Map(orderedIds.map((id, i) => [id, i]))
    setItems((prev) =>
      prev.map((c) => (position.has(c.id) ? { ...c, sortOrder: position.get(c.id) ?? c.sortOrder } : c)),
    )
    setBusy(true)
    setError(null)
    try {
      await reorderCategories(parentId, orderedIds, authFetch)
    } catch (err) {
      setError(t(`errors.${errorCodeOf(err) ?? 'generic'}`, { defaultValue: t('errors.reorderFailed') }))
      await reload().catch(() => undefined)
    } finally {
      setBusy(false)
    }
  }

  function siblingIds(parentId: number | null): number[] {
    if (parentId == null) return roots.map((r) => r.id)
    const parent = byId.get(parentId)
    return parent ? visibleChildren(parent).map((c) => c.id) : []
  }

  function onMove(id: number, direction: 'up' | 'down', parentId?: number) {
    if (busy || searching) return
    const ids = siblingIds(parentId ?? null)
    const index = ids.indexOf(id)
    if (index < 0) return
    const target = direction === 'up' ? index - 1 : index + 1
    if (target < 0 || target >= ids.length) return
    const next = [...ids]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    void applyReorder(parentId ?? null, next)
  }

  function onDropReorder(fromId: number, toId: number, parentId?: number) {
    if (busy || searching) return
    const ids = siblingIds(parentId ?? null)
    const next = moveIds(ids, fromId, toId)
    if (!next) return
    void applyReorder(parentId ?? null, next)
  }

  async function onDelete(item: CategoriesTableItem) {
    const c = byId.get(item.id)
    if (!c) return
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

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  return (
    <AdminPage
      title={t('categoriesTitle')}
      description={t('categoriesHint')}
      actions={
        <ButtonLink to="/admin/categories/new" size="sm">
          {t('createCategory')}
        </ButtonLink>
      }
    >
      <form role="search" className="max-w-sm" onSubmit={(e) => e.preventDefault()}>
        <label className="sr-only" htmlFor="category-search">
          {t('searchCategories')}
        </label>
        <Input
          id="category-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('searchCategories')}
        />
      </form>

      {error ? (
        <p role="alert" className="text-sm text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}
      {searching ? null : <p className="text-xs text-[var(--color-text-muted)]">{t('reorderHint')}</p>}

      {tableCategories.length === 0 ? (
        <EmptyState title={t('categoriesEmpty')} description={t('categoriesEmptyHint')} />
      ) : (
        <CategoriesTable
          categories={tableCategories}
          dragDisabled={busy || searching}
          onMove={onMove}
          onEdit={(item) => navigate(`/admin/categories/${item.id}`)}
          onDelete={(item) => void onDelete(item)}
          getDragHandleProps={(item, parentId) =>
            buildCategoryDragHandleProps({
              disabled: busy || searching,
              dragId,
              overId,
              setDragId,
              setOverId,
              onDropReorder,
              parentId,
              itemId: item.id,
            })
          }
          labels={{
            name: t('name'),
            slug: t('slug'),
            subcategories: t('subcategories'),
            articles: t('articlesTitle'),
            status: t('isActive'),
            active: t('active'),
            inactive: t('inactive'),
            edit: t('edit'),
            delete: t('delete'),
            moveUp: t('moveUp'),
            moveDown: t('moveDown'),
            collapse: t('collapse'),
            expand: t('expand'),
          }}
        />
      )}
    </AdminPage>
  )
}

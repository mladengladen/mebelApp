import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import { Toast, type ToastMessage } from '../../../components/ui/Toast'
import { useAuth } from '../../../lib/auth/AuthContext'
import {
  listArticles,
  setArticleActive,
  type AdminArticleListItem,
} from '../api/adminCatalogApi'
import { AdminListToolbar } from '../components/AdminListToolbar'
import { AdminPage } from '../components/AdminPage'
import { AdminTableCard } from '../components/AdminTableCard'
import { StatusSwitch } from '../components/StatusSwitch'
import { ThumbCell } from '../components/ThumbCell'

const PAGE_SIZE = 10

export function AdminArticlesPage() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState<AdminArticleListItem[]>([])
  const [total, setTotal] = useState(0)
  const [allCount, setAllCount] = useState(0)
  const [activeCount, setActiveCount] = useState(0)
  const [inactiveCount, setInactiveCount] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<number | null>(null)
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
    setPage(1)
    setSearch(value.trim())
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await listArticles(
          {
            search: search || undefined,
            isActive: statusFilter === 'all' ? undefined : statusFilter === 'active',
            page,
            pageSize: PAGE_SIZE,
          },
          authFetch,
        )
        if (!cancelled) {
          setItems(res.items)
          setTotal(res.totalCount)
          setAllCount(res.allCount)
          setActiveCount(res.activeCount)
          setInactiveCount(res.inactiveCount)
          setError(null)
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
  }, [search, statusFilter, page, authFetch, t])

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  async function onToggleActive(article: AdminArticleListItem, next: boolean) {
    const prev = article.isActive
    setItems((list) => list.map((a) => (a.id === article.id ? { ...a, isActive: next } : a)))
    setActiveCount((c) => c + (next ? 1 : -1))
    setInactiveCount((c) => c + (next ? -1 : 1))
    setTogglingId(article.id)
    try {
      await setArticleActive(article.id, next, authFetch)
      if (statusFilter !== 'all') {
        setItems((list) => list.filter((a) => a.isActive === (statusFilter === 'active')))
        setTotal((n) => Math.max(0, n - 1))
      }
    } catch {
      setItems((list) => list.map((a) => (a.id === article.id ? { ...a, isActive: prev } : a)))
      setActiveCount((c) => c + (prev ? 1 : -1))
      setInactiveCount((c) => c + (prev ? -1 : 1))
      showToast({ kind: 'error', text: t('errors.articleActiveToggleFailed') })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <AdminPage
      title={t('articlesTitle')}
      actions={
        <ButtonLink to="/admin/articles/new" size="sm">
          + {t('createArticle')}
        </ButtonLink>
      }
    >
      <AdminListToolbar
        search={search}
        onSearchChange={onSearchChange}
        placeholder={t('searchArticles')}
        chips={[
          {
            id: 'all',
            label: t('filterAll'),
            count: allCount,
            active: statusFilter === 'all',
            onSelect: () => {
              setStatusFilter('all')
              setPage(1)
            },
          },
          {
            id: 'active',
            label: t('filterActive'),
            count: activeCount,
            active: statusFilter === 'active',
            onSelect: () => {
              setStatusFilter('active')
              setPage(1)
            },
          },
          {
            id: 'inactive',
            label: t('filterInactive'),
            count: inactiveCount,
            active: statusFilter === 'inactive',
            onSelect: () => {
              setStatusFilter('inactive')
              setPage(1)
            },
          },
        ]}
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error ? (
        <p className="text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : items.length === 0 ? (
        <EmptyState title={t('articlesEmpty')} description={t('articlesEmptyHint')} />
      ) : (
        <>
          <AdminTableCard>
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
                  <th className="px-4 py-3 font-medium">{t('articleImage')}</th>
                  <th className="px-3 py-3 font-medium">{t('nameMk')}</th>
                  <th className="px-3 py-3 font-medium">{t('categoriesTitle')}</th>
                  <th className="px-3 py-3 font-medium">{t('variants')}</th>
                  <th className="px-3 py-3 font-medium">{t('isActive')}</th>
                  <th className="w-10 px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr
                    key={a.id}
                    className="h-[60px] cursor-pointer border-t border-[var(--color-border)] transition-colors hover:bg-[var(--color-surface)]"
                    onClick={() => navigate(`/admin/articles/${a.id}`)}
                  >
                    <td className="px-4 py-2">
                      <ThumbCell src={a.thumbUrl} alt="" />
                    </td>
                    <td className="px-3 py-2">
                      <Link
                        to={`/admin/articles/${a.id}`}
                        className="font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {a.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex rounded-full bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent)]">
                        {a.categoryName}
                      </span>
                    </td>
                    <td className="px-3 py-2 tabular-nums text-[var(--color-text-soft)]">{a.variantCount}</td>
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <StatusSwitch
                        checked={a.isActive}
                        disabled={togglingId === a.id}
                        ariaLabel={`${t('active')}: ${a.name}`}
                        activeLabel={t('active')}
                        inactiveLabel={t('inactive')}
                        onChange={(next) => void onToggleActive(a, next)}
                      />
                    </td>
                    <td className="px-3 py-2 text-[var(--color-text-muted)]">
                      <span aria-hidden="true" className="text-lg">
                        ›
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableCard>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              {t('prevPage')}
            </Button>
            <span className="text-sm text-[var(--color-text-muted)]">
              {t('articlesPagination', { page, pages, count: total })}
            </span>
            <Button type="button" variant="secondary" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              {t('nextPage')}
            </Button>
          </div>
        </>
      )}

      <Toast toast={toast} />
    </AdminPage>
  )
}

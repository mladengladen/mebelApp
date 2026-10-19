import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Spinner } from '../../../components/ui/Spinner'
import { EmptyState } from '../../../components/ui/EmptyState'
import { useAuth } from '../../../lib/auth/AuthContext'
import { listArticles, type AdminArticleListItem } from '../api/adminCatalogApi'

export function AdminArticlesPage() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const [items, setItems] = useState<AdminArticleListItem[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [applied, setApplied] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await listArticles({ search: applied || undefined, page, pageSize: 24 }, authFetch)
        if (!cancelled) {
          setItems(res.items)
          setTotal(res.totalCount)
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
  }, [applied, page, authFetch, t])

  const pages = Math.max(1, Math.ceil(total / 24))

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <Link to="/admin" className="text-sm text-[var(--color-accent)]">
            ← {t('adminHome')}
          </Link>
          <h1 className="text-2xl font-semibold">{t('articlesTitle')}</h1>
        </div>
        <Link
          to="/admin/articles/new"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-contrast)]"
        >
          {t('createArticle')}
        </Link>
      </div>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          setApplied(search.trim())
        }}
      >
        <Input
          className="max-w-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('searchArticles')}
        />
        <Button type="submit">{t('applyFilters')}</Button>
      </form>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error ? (
        <p className="text-[var(--color-danger)]">{error}</p>
      ) : items.length === 0 ? (
        <EmptyState title={t('articlesEmpty')} description={t('articlesEmptyHint')} />
      ) : (
        <>
          <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)] md:hidden">
            {items.map((a) => (
              <li key={a.id} className="flex gap-3 p-3">
                {a.thumbUrl ? (
                  <img src={a.thumbUrl} alt="" className="size-16 rounded object-cover" />
                ) : (
                  <div className="size-16 rounded bg-[var(--color-surface)]" />
                )}
                <div className="min-w-0 flex-1">
                  <Link to={`/admin/articles/${a.id}`} className="font-medium text-[var(--color-accent)]">
                    {a.name}
                  </Link>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {a.categoryName} · {a.variantCount} var · {a.isActive ? t('active') : t('inactive')}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--color-surface)] text-[var(--color-text-muted)]">
                <tr>
                  <th className="px-3 py-2">{t('nameMk')}</th>
                  <th className="px-3 py-2">{t('categoriesTitle')}</th>
                  <th className="px-3 py-2">{t('variants')}</th>
                  <th className="px-3 py-2">{t('isActive')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} className="border-t border-[var(--color-border)]">
                    <td className="px-3 py-2">
                      <Link to={`/admin/articles/${a.id}`} className="font-medium text-[var(--color-accent)]">
                        {a.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{a.categoryName}</td>
                    <td className="px-3 py-2">{a.variantCount}</td>
                    <td className="px-3 py-2">{a.isActive ? t('active') : t('inactive')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between">
            <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              {t('prevPage')}
            </Button>
            <span className="text-sm text-[var(--color-text-muted)]">
              {page} / {pages}
            </span>
            <Button type="button" variant="secondary" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              {t('nextPage')}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

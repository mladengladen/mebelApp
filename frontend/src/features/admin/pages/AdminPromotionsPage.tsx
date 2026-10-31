import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '../../../components/ui/ButtonLink'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Spinner } from '../../../components/ui/Spinner'
import { useAuth } from '../../../lib/auth/AuthContext'
import { listPromotions, type AdminPromotionListItem } from '../api/adminCatalogApi'
import { AdminListToolbar } from '../components/AdminListToolbar'
import { AdminPage } from '../components/AdminPage'
import { AdminTableCard } from '../components/AdminTableCard'
import { ThumbCell } from '../components/ThumbCell'

function statusKey(status: number): 'promoStatusDraft' | 'promoStatusActive' | 'promoStatusInactive' {
  if (status === 2) return 'promoStatusActive'
  if (status === 3) return 'promoStatusInactive'
  return 'promoStatusDraft'
}

export function AdminPromotionsPage() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState<AdminPromotionListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const onSearchChange = useCallback((value: string) => {
    setSearch(value.trim())
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const data = await listPromotions(authFetch)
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

  const filtered = useMemo(() => {
    if (!search) return items
    const q = search.toLowerCase()
    return items.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.nameEn ?? '').toLowerCase().includes(q),
    )
  }, [items, search])

  return (
    <AdminPage
      title={t('promotionsTitle')}
      actions={
        <ButtonLink to="/admin/promotions/new" size="sm">
          + {t('createPromotion')}
        </ButtonLink>
      }
    >
      <AdminListToolbar
        search={search}
        onSearchChange={onSearchChange}
        placeholder={t('searchPromotions')}
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error ? (
        <p className="text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : filtered.length === 0 ? (
        <EmptyState title={t('promotionsEmpty')} description={t('promotionsEmptyHint')} />
      ) : (
        <AdminTableCard>
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
                <th className="px-4 py-3 font-medium">{t('banner')}</th>
                <th className="px-3 py-3 font-medium">{t('name')}</th>
                <th className="px-3 py-3 font-medium">{t('isActive')}</th>
                <th className="px-3 py-3 font-medium">{t('promoArticlesCol')}</th>
                <th className="w-10 px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr
                  key={p.id}
                  className="h-[60px] cursor-pointer border-t border-[var(--color-border)] transition-colors hover:bg-[var(--color-surface)]"
                  onClick={() => navigate(`/admin/promotions/${p.id}`)}
                >
                  <td className="px-4 py-2">
                    <ThumbCell src={null} alt="" />
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      to={`/admin/promotions/${p.id}`}
                      className="font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {p.name}
                    </Link>
                    {p.nameEn ? (
                      <p className="text-xs text-[var(--color-text-muted)]">{p.nameEn}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        p.status === 2
                          ? 'inline-flex rounded-full bg-[color-mix(in_srgb,#2F5D3A_16%,white)] px-2.5 py-1 text-xs font-medium text-[#2F5D3A]'
                          : 'inline-flex rounded-full bg-[var(--color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-soft)]'
                      }
                    >
                      {t(statusKey(p.status))}
                    </span>
                  </td>
                  <td className="px-3 py-2 tabular-nums text-[var(--color-text-soft)]">{p.articleCount}</td>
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
      )}
    </AdminPage>
  )
}

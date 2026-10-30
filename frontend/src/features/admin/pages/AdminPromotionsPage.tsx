import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Spinner } from '../../../components/ui/Spinner'
import { EmptyState } from '../../../components/ui/EmptyState'
import { useAuth } from '../../../lib/auth/AuthContext'
import { listPromotions, type AdminPromotionListItem } from '../api/adminCatalogApi'
import { AdminPage } from '../components/AdminPage'
import { ButtonLink } from '../../../components/ui/ButtonLink'

const statusLabel: Record<number, string> = { 1: 'Draft', 2: 'Active', 3: 'Inactive' }

export function AdminPromotionsPage() {
  const { t } = useTranslation('admin')
  const { authFetch } = useAuth()
  const [items, setItems] = useState<AdminPromotionListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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

  return (
    <AdminPage
      title={t('promotionsTitle')}
      actions={
        <ButtonLink to="/admin/promotions/new" size="sm">
          {t('createPromotion')}
        </ButtonLink>
      }
    >
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error ? (
        <p className="text-[var(--color-danger)]">{error}</p>
      ) : items.length === 0 ? (
        <EmptyState title={t('promotionsEmpty')} description={t('promotionsEmptyHint')} />
      ) : (
        <ul className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
          {items.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <Link to={`/admin/promotions/${p.id}`} className="font-medium text-[var(--color-accent)]">
                  {p.name}
                </Link>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {statusLabel[p.status] ?? p.status} · {p.articleCount} art
                  {p.showAsBanner ? ` · ${t('banner')}` : ''}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  )
}

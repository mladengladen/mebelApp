import { useLocation, useSearchParams } from 'react-router-dom'
import { Skeleton } from '../ui/Skeleton'
import { useCategories } from '../../features/shop/catalog/hooks/useCategories'
import { CategoryTree } from '../../features/shop/catalog/components/CategoryTree'

const categoryHref = (slug: string | null) => (slug ? `/articles?category=${encodeURIComponent(slug)}` : '/articles')

/** The category tree with its loading state, for the desktop categories panel and the phone menu. */
export function CategoryList({ onNavigate }: { onNavigate: () => void }) {
  const { categories, loading } = useCategories()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const active = pathname === '/articles' ? params.get('category') ?? '' : null

  if (loading) {
    return (
      <div className="space-y-6 pt-3" aria-busy="true">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-2/3" />
        ))}
      </div>
    )
  }

  // Outside the catalog nothing is current, not even "All categories".
  return <CategoryTree categories={categories} active={active} hrefFor={categoryHref} onNavigate={onNavigate} />
}

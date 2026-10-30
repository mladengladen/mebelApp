import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../components/seo/Seo'
import { Breadcrumbs, type Crumb } from '../../../components/ui/Breadcrumbs'
import { Button } from '../../../components/ui/Button'
import { Drawer } from '../../../components/ui/Drawer'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { ArticleGrid } from '../components/ArticleGrid'
import { useCatalogQuery, type CatalogFilters } from './hooks/useCatalogQuery'
import { useCatalogArticles } from './hooks/useCatalogArticles'
import { useCatalogOptions } from './hooks/useCatalogOptions'
import { useActiveFilterChips } from './hooks/useActiveFilterChips'
import { CategoryTabs } from './components/CategoryTabs'
import { SubcategoryLinks } from './components/SubcategoryLinks'
import { CatalogToolbar } from './components/CatalogToolbar'
import { CatalogSearch } from './components/CatalogSearch'
import { FilterPanel } from './components/FilterPanel'
import { ActiveFilters } from './components/ActiveFilters'
import { findCategory } from './utils/findCategory'

const SIDEBAR_FORM = 'catalog-filters-sidebar'
const SHEET_FORM = 'catalog-filters-sheet'

export function CatalogPage() {
  const { t } = useTranslation(['catalog', 'common'])
  const query = useCatalogQuery()
  const { page, sort, category, search, filters, updateParams, categoryHref, applyFilters, clearFilters } = query
  const { items, totalPages, totalCount, loading } = useCatalogArticles(query)
  const { categories, options } = useCatalogOptions(category)
  const chips = useActiveFilterChips(filters, search, options, updateParams)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const current = category ? findCategory(categories, category) : null
  const title = search ? t('catalog:resultsFor', { query: search }) : current?.name ?? t('catalog:collectionTitle')
  const crumbs: Crumb[] = [
    { label: t('common:home'), to: '/' },
    { label: t('common:articles'), to: '/articles' },
    ...(current ? [{ label: current.name }] : []),
  ]
  // Remount the filter forms when the URL filters change so their drafts start from the URL again.
  const filtersKey = JSON.stringify([filters, options])
  const filterCount = chips.filter((c) => c.key !== 'search').length

  function onApply(next: CatalogFilters) {
    applyFilters(next)
    setFiltersOpen(false)
  }

  function onClear() {
    clearFilters()
    setFiltersOpen(false)
  }

  function onSearch(q: string, replace: boolean) {
    updateParams({ search: q || null }, { replace })
  }

  function onPageChange(next: number) {
    updateParams({ page: String(next) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      <Seo title={`${current?.name ?? t('common:articles')} — Mebel`} description={t('catalog:catalogDescription')} />

      <header className="space-y-6">
        <Breadcrumbs items={crumbs} />
        <h1 className="display-heading text-[length:var(--text-4xl)]">{title}</h1>
        <CategoryTabs categories={categories} active={category} hrefFor={categoryHref} />
      </header>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] xl:gap-16">
        <aside className="hidden lg:block" aria-label={t('catalog:filters')}>
          <div className="space-y-6">
            {/* No gap between search and the filter sections: each section is its own ruled row. */}
            <div>
              <CatalogSearch value={search} onSearch={onSearch} className="border-b border-[var(--color-border)] pb-6" />
              <FilterPanel key={filtersKey} formId={SIDEBAR_FORM} initial={filters} options={options} onApply={onApply} />
            </div>
            <div className="flex flex-col gap-2">
              <Button type="submit" form={SIDEBAR_FORM} className="w-full">
                {t('catalog:applyFilters')}
              </Button>
              <Button type="button" variant="link" className="self-center text-xs" onClick={onClear}>
                {t('catalog:clearFilters')}
              </Button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 space-y-8">
          {/* Below desktop the filters live in a drawer, so the search sits above the results instead. */}
          <CatalogSearch value={search} onSearch={onSearch} className="lg:hidden" />
          <CatalogToolbar
            totalCount={totalCount}
            loading={loading}
            sort={sort}
            activeFilterCount={filterCount}
            subcategories={<SubcategoryLinks categories={categories} active={category} hrefFor={categoryHref} />}
            onSortChange={(value) => updateParams({ sort: value })}
            onOpenFilters={() => setFiltersOpen(true)}
          />
          <ActiveFilters chips={chips} onClearAll={clearFilters} />
          <ArticleGrid
            articles={items}
            loading={loading}
            layout="withSidebar"
            empty={
              <EmptyState
                title={t('catalog:noResults')}
                description={t('catalog:noResultsHint')}
                action={
                  <Button type="button" variant="secondary" onClick={clearFilters}>
                    {t('catalog:clearFilters')}
                  </Button>
                }
              />
            }
          />
          <div className="pt-6">
            <Pagination page={page} totalPages={totalPages} onChange={onPageChange} />
          </div>
        </div>
      </div>

      <Drawer
        open={filtersOpen}
        title={t('catalog:filters')}
        onClose={() => setFiltersOpen(false)}
        footer={
          <div className="flex items-center gap-3">
            <Button type="button" variant="secondary" className="flex-1" onClick={onClear}>
              {t('catalog:clearFilters')}
            </Button>
            <Button type="submit" form={SHEET_FORM} className="flex-[2]">
              {t('catalog:showResults')}
            </Button>
          </div>
        }
      >
        <FilterPanel key={filtersKey} formId={SHEET_FORM} initial={filters} options={options} onApply={onApply} />
      </Drawer>
    </div>
  )
}

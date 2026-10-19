import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../lib/api/client'
import { ArticleCard } from '../components/ArticleCard'
import { Seo } from '../../../components/seo/Seo'
import { Spinner } from '../../../components/ui/Spinner'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import type { PriceDto } from '../../../components/price/Price'

type ArticleCardDto = {
  id: number
  name: string
  slug: string
  images: { thumbnail: string | null; card: string | null; full: string | null }
  price: PriceDto
  showFrom: boolean
  stockState: { state: string; stockLeft: number | null }
  hasPromotion: boolean
}

type FilterOption = { id: number; name: string; hexCode?: string | null }
type CategoryDto = { id: number; name: string; slug: string; children: CategoryDto[] }

export function CatalogPage() {
  const { t, i18n } = useTranslation(['catalog', 'common'])
  const [params, setParams] = useSearchParams()
  const [items, setItems] = useState<ArticleCardDto[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [colors, setColors] = useState<FilterOption[]>([])
  const [sizes, setSizes] = useState<FilterOption[]>([])
  const [angles, setAngles] = useState<FilterOption[]>([])

  const page = Number(params.get('page') ?? '1') || 1
  const sort = params.get('sort') ?? 'newest'
  const category = params.get('category') ?? ''
  const search = params.get('search') ?? ''
  const minPrice = params.get('minPrice') ?? ''
  const maxPrice = params.get('maxPrice') ?? ''
  const inStock = params.get('inStock') === '1'
  const colorIds = useMemo(() => (params.get('colors') ?? '').split(',').filter(Boolean).map(Number), [params])
  const sizeIds = useMemo(() => (params.get('sizes') ?? '').split(',').filter(Boolean).map(Number), [params])
  const angleIds = useMemo(() => (params.get('angles') ?? '').split(',').filter(Boolean).map(Number), [params])

  const [draft, setDraft] = useState({
    minPrice,
    maxPrice,
    inStock,
    colorIds,
    sizeIds,
    angleIds,
  })

  useEffect(() => {
    setDraft({ minPrice, maxPrice, inStock, colorIds, sizeIds, angleIds })
  }, [minPrice, maxPrice, inStock, colorIds, sizeIds, angleIds])

  useEffect(() => {
    void (async () => {
      const headers = { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' }
      const [c, f] = await Promise.all([
        apiFetch('/api/categories', { headers }),
        apiFetch('/api/filter-options', { headers }),
      ])
      if (c.ok) setCategories(await c.json())
      if (f.ok) {
        const data = await f.json()
        setColors(data.colors ?? [])
        setSizes(data.sizes ?? [])
        setAngles(data.angles ?? [])
      }
    })()
  }, [i18n.language])

  useEffect(() => {
    void (async () => {
      setLoading(true)
      const qs = new URLSearchParams()
      qs.set('page', String(page))
      qs.set('pageSize', '24')
      qs.set('sort', sort)
      if (category) qs.set('category', category)
      if (search) qs.set('search', search)
      if (minPrice) qs.set('minPrice', minPrice)
      if (maxPrice) qs.set('maxPrice', maxPrice)
      if (inStock) qs.set('inStock', 'true')
      colorIds.forEach((id) => qs.append('colorIds', String(id)))
      sizeIds.forEach((id) => qs.append('sizeIds', String(id)))
      angleIds.forEach((id) => qs.append('angleIds', String(id)))

      const res = await apiFetch(`/api/articles?${qs}`, {
        headers: { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' },
      })
      if (res.ok) {
        const data = await res.json()
        setItems(data.items ?? [])
        setTotalPages(data.totalPages ?? 0)
        setTotalCount(data.totalCount ?? 0)
      }
      setLoading(false)
    })()
  }, [page, sort, category, search, minPrice, maxPrice, inStock, colorIds, sizeIds, angleIds, i18n.language])

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    })
    if (!('page' in patch)) next.set('page', '1')
    setParams(next)
  }

  function applyFilters() {
    updateParams({
      minPrice: draft.minPrice || null,
      maxPrice: draft.maxPrice || null,
      inStock: draft.inStock ? '1' : null,
      colors: draft.colorIds.length ? draft.colorIds.join(',') : null,
      sizes: draft.sizeIds.length ? draft.sizeIds.join(',') : null,
      angles: draft.angleIds.length ? draft.angleIds.join(',') : null,
    })
    setFiltersOpen(false)
  }

  function clearFilters() {
    setDraft({ minPrice: '', maxPrice: '', inStock: false, colorIds: [], sizeIds: [], angleIds: [] })
    updateParams({
      minPrice: null,
      maxPrice: null,
      inStock: null,
      colors: null,
      sizes: null,
      angles: null,
      category: null,
      search: null,
    })
    setFiltersOpen(false)
  }

  function toggleId(list: number[], id: number) {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
  }

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 text-sm font-semibold">{t('catalog:categories')}</h3>
        <ul className="space-y-1 text-sm">
          <li>
            <button type="button" className={!category ? 'font-semibold text-[var(--color-accent)]' : ''} onClick={() => updateParams({ category: null })}>
              {t('catalog:allCategories')}
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={category === c.slug ? 'font-semibold text-[var(--color-accent)]' : ''}
                onClick={() => updateParams({ category: c.slug })}
              >
                {c.name}
              </button>
              {c.children?.length ? (
                <ul className="ml-3 mt-1 space-y-1">
                  {c.children.map((ch) => (
                    <li key={ch.id}>
                      <button
                        type="button"
                        className={category === ch.slug ? 'font-semibold text-[var(--color-accent)]' : ''}
                        onClick={() => updateParams({ category: ch.slug })}
                      >
                        {ch.name}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm">
          {t('catalog:minPrice')}
          <Input value={draft.minPrice} onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })} inputMode="decimal" />
        </label>
        <label className="text-sm">
          {t('catalog:maxPrice')}
          <Input value={draft.maxPrice} onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })} inputMode="decimal" />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={draft.inStock} onChange={(e) => setDraft({ ...draft, inStock: e.target.checked })} />
        {t('catalog:inStockOnly')}
      </label>

      <FilterChips
        title={t('catalog:colors')}
        options={colors}
        selected={draft.colorIds}
        onToggle={(id) => setDraft({ ...draft, colorIds: toggleId(draft.colorIds, id) })}
      />
      <FilterChips
        title={t('catalog:sizes')}
        options={sizes}
        selected={draft.sizeIds}
        onToggle={(id) => setDraft({ ...draft, sizeIds: toggleId(draft.sizeIds, id) })}
      />
      <FilterChips
        title={t('catalog:angles')}
        options={angles}
        selected={draft.angleIds}
        onToggle={(id) => setDraft({ ...draft, angleIds: toggleId(draft.angleIds, id) })}
      />

      <div className="flex gap-2">
        <Button type="button" className="flex-1" onClick={applyFilters}>
          {t('catalog:applyFilters')}
        </Button>
        <Button type="button" variant="secondary" onClick={clearFilters}>
          {t('catalog:clearFilters')}
        </Button>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <Seo title={`Mebel — ${t('common:articles')}`} description={t('catalog:catalogDescription')} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <nav className="mb-1 text-sm text-[var(--color-text-muted)]">
            <Link to="/">{t('common:homeHeadline')}</Link>
            <span className="mx-1">/</span>
            <span>{t('common:articles')}</span>
          </nav>
          <h1 className="text-2xl font-semibold">{t('common:articles')}</h1>
          <p className="text-sm text-[var(--color-text-muted)]">{t('catalog:resultCount', { count: totalCount })}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
            {t('catalog:filters')}
          </Button>
          <label className="text-sm">
            <span className="sr-only">{t('catalog:sort')}</span>
            <select
              className="min-h-11 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2"
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
            >
              <option value="newest">{t('catalog:sortNewest')}</option>
              <option value="price_asc">{t('catalog:sortPriceAsc')}</option>
              <option value="price_desc">{t('catalog:sortPriceDesc')}</option>
              <option value="name">{t('catalog:sortName')}</option>
            </select>
          </label>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">{filterPanel}</aside>
        <div>
          {loading ? (
            <div className="flex justify-center py-16">
              <Spinner />
            </div>
          ) : items.length === 0 ? (
            <p className="text-[var(--color-text-muted)]">{t('catalog:noResults')}</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((a, i) => (
                <ArticleCard key={a.id} {...a} eager={i < 3} />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => updateParams({ page: String(page - 1) })}>
                {t('catalog:prev')}
              </Button>
              <span className="text-sm">
                {page} / {totalPages}
              </span>
              <Button
                type="button"
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => updateParams({ page: String(page + 1) })}
              >
                {t('catalog:next')}
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {filtersOpen ? (
        <div className="fixed inset-0 z-[var(--z-modal)] lg:hidden" role="dialog" aria-modal="true">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label={t('catalog:close')} onClick={() => setFiltersOpen(false)} />
          <div className="animate-fade-up absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[var(--radius-lg)] bg-[var(--color-bg)] p-5 shadow-[var(--shadow-md)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t('catalog:filters')}</h2>
              <Button type="button" variant="ghost" onClick={() => setFiltersOpen(false)}>
                {t('catalog:close')}
              </Button>
            </div>
            {filterPanel}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function FilterChips({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string
  options: FilterOption[]
  selected: number[]
  onToggle: (id: number) => void
}) {
  if (!options.length) return null
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = selected.includes(o.id)
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onToggle(o.id)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] border px-3 text-sm ${
                active ? 'border-[var(--color-accent)] bg-[color-mix(in_srgb,var(--color-accent)_12%,transparent)]' : 'border-[var(--color-border)]'
              }`}
            >
              {o.hexCode ? <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: o.hexCode }} /> : null}
              {o.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../lib/api/client'
import { ArticleCard } from '../components/ArticleCard'
import { Seo } from '../../../components/seo/Seo'
import { Spinner } from '../../../components/ui/Spinner'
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

type CategoryDto = { id: number; name: string; slug: string; children: CategoryDto[] }
type BannerDto = { promotionId: number; name: string; imageUrl: string | null; articleSlug: string | null }

export function HomePage() {
  const { t, i18n } = useTranslation(['common', 'catalog'])
  const [articles, setArticles] = useState<ArticleCardDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [banners, setBanners] = useState<BannerDto[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [bannerIndex, setBannerIndex] = useState(0)

  useEffect(() => {
    void (async () => {
      setLoading(true)
      const headers = { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' }
      const [a, c, b] = await Promise.all([
        apiFetch('/api/articles?page=1&pageSize=12&sort=newest', { headers }),
        apiFetch('/api/categories', { headers }),
        apiFetch('/api/promotions/banners', { headers }),
      ])
      if (a.ok) {
        const data = await a.json()
        setArticles(data.items ?? [])
      }
      if (c.ok) setCategories(await c.json())
      if (b.ok) setBanners(await b.json())
      setLoading(false)
    })()
  }, [i18n.language])

  useEffect(() => {
    if (banners.length < 2) return
    const id = window.setInterval(() => setBannerIndex((i) => (i + 1) % banners.length), 5000)
    return () => window.clearInterval(id)
  }, [banners.length])

  function onSearch(e: FormEvent) {
    e.preventDefault()
    const q = search.trim()
    window.location.href = q ? `/articles?search=${encodeURIComponent(q)}` : '/articles'
  }

  return (
    <div className="space-y-12">
      <Seo title={`Mebel — ${t('common:homeHeadline')}`} description={t('common:homeSubtext')} />

      <section className="relative -mx-4 overflow-hidden md:mx-0 md:rounded-[var(--radius-lg)]">
        <div
          className="relative flex min-h-[70vh] flex-col justify-end bg-[linear-gradient(160deg,#2c2824_0%,#5a5046_45%,#c4a574_100%)] px-6 py-16 text-[var(--color-accent-contrast)] md:min-h-[28rem] md:px-10"
          style={{
            backgroundImage:
              "linear-gradient(180deg, rgba(28,24,20,0.15), rgba(28,24,20,0.72)), url('/images/hero-living.svg')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="animate-fade-up max-w-xl space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/80">Mebel</p>
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{t('common:homeHeadline')}</h1>
            <p className="text-base text-white/85 md:text-lg">{t('common:homeSubtext')}</p>
            <Link
              to="/articles"
              className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] px-5 text-sm font-semibold text-[var(--color-accent-contrast)] transition-colors hover:bg-[var(--color-accent-hover)]"
            >
              {t('common:homeCta')}
            </Link>
          </div>
        </div>
      </section>

      <form onSubmit={onSearch} className="flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="home-search">
          {t('catalog:search')}
        </label>
        <input
          id="home-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('catalog:searchPlaceholder')}
          className="min-h-11 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
        />
        <button
          type="submit"
          className="min-h-11 rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-contrast)]"
        >
          {t('catalog:search')}
        </button>
      </form>

      {banners.length > 0 ? (
        <section className="space-y-3" aria-label={t('catalog:banners')}>
          <h2 className="text-xl font-semibold">{t('catalog:banners')}</h2>
          <div className="relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)]">
            {banners.map((b, i) => (
              <div
                key={b.promotionId}
                className={`transition-opacity duration-500 ${i === bannerIndex ? 'relative opacity-100' : 'pointer-events-none absolute inset-0 opacity-0'}`}
              >
                <Link to={b.articleSlug ? `/articles/${b.articleSlug}` : '/articles'} className="block">
                  {b.imageUrl ? (
                    <img src={b.imageUrl} alt={b.name} className="aspect-[16/9] w-full object-cover" />
                  ) : (
                    <div className="flex aspect-[16/9] items-center justify-center bg-[var(--color-surface)] text-lg font-medium">
                      {b.name}
                    </div>
                  )}
                </Link>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-xl font-semibold">{t('catalog:categories')}</h2>
          <Link to="/articles" className="text-sm text-[var(--color-accent)]">
            {t('catalog:viewAll')}
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link
              key={c.id}
              to={`/articles?category=${c.slug}`}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-2 text-sm font-medium hover:border-[var(--color-accent)]"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">{t('catalog:articles')}</h2>
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : articles.length === 0 ? (
          <p className="text-[var(--color-text-muted)]">{t('catalog:noResults')}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a, i) => (
              <ArticleCard key={a.id} {...a} eager={i < 3} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

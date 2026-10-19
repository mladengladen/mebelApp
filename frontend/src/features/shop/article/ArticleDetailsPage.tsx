import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { apiFetch } from '../../../lib/api/client'
import { Price, type PriceDto } from '../../../components/price/Price'
import { Seo } from '../../../components/seo/Seo'
import { Spinner } from '../../../components/ui/Spinner'
import { Button } from '../../../components/ui/Button'
import { useCart } from '../../../lib/cart/CartContext'

type VariantOption = { id: number; name: string; hexCode?: string | null }
type Variant = {
  id: number
  sku: string
  sizeId: number | null
  colorId: number | null
  angleId: number | null
  price: PriceDto
  stockState: { state: string; stockLeft: number | null }
  isActive: boolean
}

type Details = {
  id: number
  name: string
  slug: string
  description: string | null
  categoryName: string
  categorySlug: string
  images: { thumbnail: string | null; card: string | null; full: string | null }
  attributes: { key: string; value: string }[]
  availableSizes: VariantOption[]
  availableColors: VariantOption[]
  availableAngles: VariantOption[]
  variants: Variant[]
  price: PriceDto
  showFrom: boolean
  stockState: { state: string; stockLeft: number | null }
}

export function ArticleDetailsPage() {
  const { slug = '' } = useParams()
  const { t, i18n } = useTranslation(['catalog', 'common'])
  const { addItem } = useCart()
  const [article, setArticle] = useState<Details | null>(null)
  const [loading, setLoading] = useState(true)
  const [sizeId, setSizeId] = useState<number | null>(null)
  const [colorId, setColorId] = useState<number | null>(null)
  const [angleId, setAngleId] = useState<number | null>(null)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    void (async () => {
      setLoading(true)
      const res = await apiFetch(`/api/articles/${slug}`, {
        headers: { 'Accept-Language': i18n.language.startsWith('mk') ? 'mk' : 'en' },
      })
      if (res.ok) {
        const data = (await res.json()) as Details
        setArticle(data)
        const first = data.variants[0]
        setSizeId(first?.sizeId ?? null)
        setColorId(first?.colorId ?? null)
        setAngleId(first?.angleId ?? null)
      } else {
        setArticle(null)
      }
      setLoading(false)
    })()
  }, [slug, i18n.language])

  const selected = useMemo(() => {
    if (!article) return null
    return (
      article.variants.find(
        (v) =>
          (sizeId == null || v.sizeId === sizeId || (v.sizeId == null && !article.availableSizes.length)) &&
          (colorId == null || v.colorId === colorId || (v.colorId == null && !article.availableColors.length)) &&
          (angleId == null || v.angleId === angleId || (v.angleId == null && !article.availableAngles.length)),
      ) ?? null
    )
  }, [article, sizeId, colorId, angleId])

  function optionAvailable(kind: 'size' | 'color' | 'angle', id: number) {
    if (!article) return false
    return article.variants.some((v) => {
      if (kind === 'size' && v.sizeId !== id) return false
      if (kind === 'color' && v.colorId !== id) return false
      if (kind === 'angle' && v.angleId !== id) return false
      if (kind !== 'size' && sizeId != null && article.availableSizes.length && v.sizeId !== sizeId) return false
      if (kind !== 'color' && colorId != null && article.availableColors.length && v.colorId !== colorId) return false
      if (kind !== 'angle' && angleId != null && article.availableAngles.length && v.angleId !== angleId) return false
      return v.stockState.state !== 'OutOfStock'
    })
  }

  function onAdd() {
    if (!article || !selected || selected.stockState.state === 'OutOfStock') return
    addItem({
      variantId: selected.id,
      quantity: 1,
      articleSlug: article.slug,
      articleName: article.name,
      finalPrice: selected.price.finalPrice,
      imageUrl: article.images.thumbnail ?? article.images.card,
    })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  if (!article) {
    return <p className="text-[var(--color-text-muted)]">{t('catalog:notFound')}</p>
  }

  const price = selected?.price ?? article.price
  const stock = selected?.stockState ?? article.stockState
  const image = article.images.full ?? article.images.card

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: article.name,
    description: article.description ?? undefined,
    image: image ? [image] : undefined,
    sku: selected?.sku,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'MKD',
      price: price.finalPrice,
      availability:
        stock.state === 'OutOfStock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    },
  }

  return (
    <div className="space-y-8 pb-28 md:pb-8">
      <Seo title={`${article.name} — Mebel`} description={article.description ?? undefined} jsonLd={jsonLd} />

      <nav className="text-sm text-[var(--color-text-muted)]">
        <Link to="/">{t('common:homeHeadline')}</Link>
        <span className="mx-1">/</span>
        <Link to={`/articles?category=${article.categorySlug}`}>{article.categoryName}</Link>
        <span className="mx-1">/</span>
        <span>{article.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-[var(--radius-lg)] bg-[var(--color-surface)]">
          {image ? (
            <img src={image} alt={article.name} width={1600} height={1200} className="aspect-[4/3] w-full object-cover" loading="eager" />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center text-[var(--color-text-muted)]">{t('catalog:noImage')}</div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{article.name}</h1>
            <div className="mt-3">
              <Price price={price} className="text-xl" />
            </div>
            {stock.state === 'LowStock' ? (
              <p className="mt-2 text-sm text-[var(--color-accent)]">{t('catalog:onlyNLeft', { count: stock.stockLeft })}</p>
            ) : stock.state === 'OutOfStock' ? (
              <p className="mt-2 text-sm text-[var(--color-text-muted)]">{t('catalog:outOfStock')}</p>
            ) : null}
          </div>

          {article.description ? <p className="text-[var(--color-text-muted)]">{article.description}</p> : null}

          {article.availableColors.length ? (
            <OptionGroup label={t('catalog:color')}>
              {article.availableColors.map((c) => {
                const enabled = optionAvailable('color', c.id)
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={!enabled}
                    aria-pressed={colorId === c.id}
                    onClick={() => setColorId(c.id)}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border px-3 text-sm disabled:opacity-40 ${
                      colorId === c.id ? 'border-[var(--color-accent)]' : 'border-[var(--color-border)]'
                    }`}
                  >
                    {c.hexCode ? <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: c.hexCode }} /> : null}
                    {c.name}
                  </button>
                )
              })}
            </OptionGroup>
          ) : null}

          {article.availableSizes.length ? (
            <OptionGroup label={t('catalog:size')}>
              {article.availableSizes.map((s) => {
                const enabled = optionAvailable('size', s.id)
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!enabled}
                    aria-pressed={sizeId === s.id}
                    onClick={() => setSizeId(s.id)}
                    className={`min-h-11 rounded-[var(--radius-md)] border px-3 text-sm disabled:opacity-40 ${
                      sizeId === s.id ? 'border-[var(--color-accent)]' : 'border-[var(--color-border)]'
                    }`}
                  >
                    {s.name}
                  </button>
                )
              })}
            </OptionGroup>
          ) : null}

          {article.availableAngles.length ? (
            <OptionGroup label={t('catalog:angle')}>
              {article.availableAngles.map((a) => {
                const enabled = optionAvailable('angle', a.id)
                return (
                  <button
                    key={a.id}
                    type="button"
                    disabled={!enabled}
                    aria-pressed={angleId === a.id}
                    onClick={() => setAngleId(a.id)}
                    className={`min-h-11 rounded-[var(--radius-md)] border px-3 text-sm disabled:opacity-40 ${
                      angleId === a.id ? 'border-[var(--color-accent)]' : 'border-[var(--color-border)]'
                    }`}
                  >
                    {a.name}
                  </button>
                )
              })}
            </OptionGroup>
          ) : null}

          {article.attributes.length ? (
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {article.attributes.map((a) => (
                <div key={a.key} className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                  <dt className="text-[var(--color-text-muted)]">{a.key}</dt>
                  <dd className="font-medium">{a.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="hidden md:block">
            <Button type="button" className="w-full" disabled={!selected || stock.state === 'OutOfStock'} onClick={onAdd}>
              {added ? t('catalog:addedToCart') : t('catalog:addToCart')}
            </Button>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-[var(--z-header)] border-t border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_94%,transparent)] p-3 backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="flex-1">
            <Price price={price} />
          </div>
          <Button type="button" disabled={!selected || stock.state === 'OutOfStock'} onClick={onAdd}>
            {added ? t('catalog:addedToCart') : t('catalog:addToCart')}
          </Button>
        </div>
      </div>
    </div>
  )
}

function OptionGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

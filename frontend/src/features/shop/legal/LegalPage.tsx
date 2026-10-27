import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../components/seo/Seo'
import { useEffect, useState } from 'react'
import { apiFetch } from '../../../lib/api/client'

const keys = ['privacy', 'cookies', 'terms', 'returns'] as const

export function LegalPage() {
  const { page } = useParams()
  const { t } = useTranslation('legal')
  const [seller, setSeller] = useState<{ company: string; tax: string; address: string } | null>(null)
  const key = keys.includes(page as (typeof keys)[number]) ? (page as (typeof keys)[number]) : 'privacy'

  useEffect(() => {
    if (key !== 'terms') return
    void (async () => {
      const res = await apiFetch('/api/public-settings')
      if (!res.ok) return
      const data = await res.json()
      setSeller({
        company: data.sellerCompanyName ?? '',
        tax: data.sellerTaxNumber ?? '',
        address: data.sellerAddress ?? '',
      })
    })()
  }, [key])

  return (
    <article className="animate-fade-up mx-auto max-w-3xl space-y-4">
      <Seo title={t(`${key}.title`)} description={t(`${key}.meta`)} />
      <h1 className="text-2xl font-semibold">{t(`${key}.title`)}</h1>
      <div className="space-y-3 text-[var(--color-text-muted)] whitespace-pre-line">{t(`${key}.body`)}</div>
      {key === 'terms' && seller ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4 text-sm">
          <p>
            <strong>{seller.company}</strong>
          </p>
          <p>{seller.tax}</p>
          <p>{seller.address}</p>
        </div>
      ) : null}
    </article>
  )
}

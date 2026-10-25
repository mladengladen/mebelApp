import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Disclosure } from '../../../../components/ui/Disclosure'
import type { ArticleDetailsDto } from '../../types/catalog'

/** Descriptive attributes and delivery / returns notes as collapsible sections. */
export function ArticleInfo({ article, sku }: { article: ArticleDetailsDto; sku: string | null }) {
  const { t } = useTranslation(['catalog', 'common'])

  return (
    <div className="border-t border-[var(--color-border)]">
      <Disclosure title={t('catalog:detailsHeading')} defaultOpen>
        <dl className="divide-y divide-[var(--color-border)] text-sm">
          {article.attributes.map((a) => (
            <div key={a.key} className="flex justify-between gap-6 py-3">
              <dt className="text-[var(--color-text-muted)]">{a.key}</dt>
              <dd className="text-right text-[var(--color-text)]">{a.value}</dd>
            </div>
          ))}
          {sku ? (
            <div className="flex justify-between gap-6 py-3">
              <dt className="text-[var(--color-text-muted)]">{t('catalog:sku')}</dt>
              <dd className="text-right font-mono text-xs tracking-wide text-[var(--color-text)]">{sku}</dd>
            </div>
          ) : null}
        </dl>
      </Disclosure>
      <Disclosure title={t('catalog:deliveryReturnsHeading')}>
        <div className="space-y-3 text-sm leading-relaxed text-[var(--color-text-soft)]">
          <p>{t('catalog:deliveryReturnsBody')}</p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/legal/returns" className="underline underline-offset-4 hover:text-[var(--color-text)]">
              {t('common:returns')}
            </Link>
            <Link to="/legal/terms" className="underline underline-offset-4 hover:text-[var(--color-text)]">
              {t('common:terms')}
            </Link>
          </p>
        </div>
      </Disclosure>
    </div>
  )
}

import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Disclosure } from '../../../../components/ui/Disclosure'
import { formatCm } from '../../../../lib/formatDimensions'
import type { ArticleDetailsDto, DimensionsDto } from '../../types/catalog'

const row = 'flex justify-between gap-6 py-3'

/** Dimensions, specifications and delivery / returns notes as collapsible sections. */
export function ArticleInfo({
  article,
  sku,
  dimensions,
}: {
  article: ArticleDetailsDto
  sku: string | null
  /** Width / height / depth of the selected variant. */
  dimensions: DimensionsDto | null
}) {
  const { t } = useTranslation(['catalog', 'common'])
  const dims = [
    { key: 'width', value: dimensions?.width },
    { key: 'height', value: dimensions?.height },
    { key: 'depth', value: dimensions?.depth },
  ].filter((d): d is { key: string; value: number } => d.value != null)

  return (
    <div>
      <Disclosure title={t('catalog:detailsHeading')} defaultOpen>
        {/* Sizes differ between the variants still in play: say what unlocks them instead of an empty box. */}
        {dims.length === 0 && !sku ? (
          <p className="text-sm text-[var(--color-text-muted)]">{t('catalog:detailsAfterChoice')}</p>
        ) : null}
        <dl className="divide-y divide-[var(--color-border)] text-sm">
          {dims.map((d) => (
            <div key={d.key} className={row}>
              <dt className="text-[var(--color-text-muted)]">{t(`catalog:${d.key}`)}</dt>
              <dd className="text-right tabular-nums text-[var(--color-text)]">{formatCm(d.value)}</dd>
            </div>
          ))}
          {sku ? (
            <div className={row}>
              <dt className="text-[var(--color-text-muted)]">{t('catalog:sku')}</dt>
              <dd className="text-right font-mono text-xs tracking-wide text-[var(--color-text)]">{sku}</dd>
            </div>
          ) : null}
        </dl>
      </Disclosure>
      {article.specifications.length > 0 ? (
        <Disclosure title={t('catalog:specificationsHeading')} defaultOpen>
          <dl className="divide-y divide-[var(--color-border)] text-sm">
            {article.specifications.map((a, i) => (
              <div key={`${a.key}-${i}`} className={row}>
                <dt className="text-[var(--color-text-muted)]">{a.key}</dt>
                <dd className="text-right text-[var(--color-text)]">{a.value}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      ) : null}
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

import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { SegmentedControl } from '../../../../components/ui/SegmentedControl'
import { ArticleDiscountRow } from './ArticleDiscountRow'
import { ArticleSearchCombobox } from './ArticleSearchCombobox'
import { BulkActionBar } from './BulkActionBar'
import {
  clamp,
  pricedFromRow,
  type CatalogArticleOption,
  type PromotionArticleRow,
} from './promotionPricing'

/** Visible rows before the list scrolls (~row height including padding). */
const SCROLL_AFTER = 5
const ROW_MAX_H = 'max-h-[calc(5*4.25rem)]'

type ViewMode = 'list' | 'grouped'

export function TargetArticlesCard({
  rows,
  selectedIds,
  viewMode,
  bulkPercent,
  searchQuery,
  searchOptions,
  onSearchChange,
  onAdd,
  onViewModeChange,
  onBulkPercentChange,
  onToggle,
  onToggleAll,
  onPercentChange,
  onFinalChange,
  onRemove,
  onApplyBulk,
  onRemoveSelected,
}: {
  rows: PromotionArticleRow[]
  selectedIds: number[]
  viewMode: ViewMode
  bulkPercent: string
  searchQuery: string
  searchOptions: CatalogArticleOption[]
  onSearchChange: (q: string) => void
  onAdd: (article: CatalogArticleOption) => void
  onViewModeChange: (mode: ViewMode) => void
  onBulkPercentChange: (v: string) => void
  onToggle: (articleId: number) => void
  onToggleAll: () => void
  onPercentChange: (articleId: number, percent: number) => void
  onFinalChange: (articleId: number, finalPrice: number) => void
  onRemove: (articleId: number) => void
  onApplyBulk: () => void
  onRemoveSelected: () => void
}) {
  const { t } = useTranslation('admin')
  const allSelected = rows.length > 0 && selectedIds.length === rows.length

  const groups = useMemo(() => {
    if (viewMode !== 'grouped') return null
    const map = new Map<number, PromotionArticleRow[]>()
    for (const row of rows) {
      const pct = Math.round(pricedFromRow(row.originalPrice, row.discountType, row.value).percent)
      const list = map.get(pct) ?? []
      list.push(row)
      map.set(pct, list)
    }
    return [...map.entries()].sort((a, b) => b[0] - a[0])
  }, [rows, viewMode])

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[0.9375rem] font-semibold">{t('targetArticles')}</h2>
          <p className="mt-0.5 text-[0.8125rem] text-[var(--color-text-muted)]">
            {t('articlesCount', { count: rows.length })}
          </p>
        </div>
        <SegmentedControl
          label={t('articleViewMode')}
          value={viewMode}
          onChange={onViewModeChange}
          options={[
            { value: 'list', label: t('viewList') },
            { value: 'grouped', label: t('viewByDiscount') },
          ]}
        />
      </div>

      <ArticleSearchCombobox
        query={searchQuery}
        onQueryChange={onSearchChange}
        options={searchOptions}
        onAdd={onAdd}
      />

      <BulkActionBar
        count={selectedIds.length}
        percent={bulkPercent}
        onPercentChange={onBulkPercentChange}
        onApply={onApplyBulk}
        onRemove={onRemoveSelected}
      />

      {rows.length === 0 ? (
        <p className="py-9 text-center text-sm text-[var(--color-text-muted)]">{t('noPromotionArticlesSearch')}</p>
      ) : (
        <div className="mt-1">
          <div className="mb-1 hidden grid-cols-[20px_minmax(0,1fr)_7.5rem_1.375rem_8.125rem_1.75rem] items-center gap-3.5 px-2 pb-2 pt-3.5 text-[0.6875rem] uppercase tracking-[0.06em] text-[var(--color-text-muted)] min-[701px]:grid">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={onToggleAll}
              aria-label={t('selectAllArticles')}
              className="size-5 accent-[var(--color-text)]"
            />
            <span>{t('articleColumn')}</span>
            <span className="text-center">{t('discountColumn')}</span>
            <span />
            <span className="pr-2 text-right">{t('finalPrice')}</span>
            <span />
          </div>

          <div
            className={clsx(
              rows.length > SCROLL_AFTER && `${ROW_MAX_H} overflow-y-auto overscroll-contain pr-1`,
            )}
          >
            {viewMode === 'list'
              ? rows.map((row) => (
                  <ArticleDiscountRow
                    key={row.articleId}
                    row={row}
                    selected={selectedIds.includes(row.articleId)}
                    onToggle={() => onToggle(row.articleId)}
                    onPercentChange={(p) => onPercentChange(row.articleId, clamp(p, 0, 100))}
                    onFinalChange={(f) => onFinalChange(row.articleId, f)}
                    onRemove={() => onRemove(row.articleId)}
                  />
                ))
              : groups?.map(([pct, groupRows]) => (
                  <div key={pct}>
                    <div className="flex items-center gap-2 px-2 pb-1 pt-3.5 text-xs font-semibold text-[var(--color-success,var(--color-accent))]">
                      <span>{t('discountGroupHeader', { percent: pct, count: groupRows.length })}</span>
                      <span className="h-px flex-1 bg-[var(--color-border)]" aria-hidden="true" />
                    </div>
                    {groupRows.map((row) => (
                      <ArticleDiscountRow
                        key={row.articleId}
                        row={row}
                        selected={selectedIds.includes(row.articleId)}
                        onToggle={() => onToggle(row.articleId)}
                        onPercentChange={(p) => onPercentChange(row.articleId, clamp(p, 0, 100))}
                        onFinalChange={(f) => onFinalChange(row.articleId, f)}
                        onRemove={() => onRemove(row.articleId)}
                      />
                    ))}
                  </div>
                ))}
          </div>
        </div>
      )}
    </section>
  )
}

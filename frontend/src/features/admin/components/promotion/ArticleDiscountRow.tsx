import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { PillInput } from '../../../../components/ui/PillInput'
import { clamp, fmt, pricedFromRow, type PromotionArticleRow } from './promotionPricing'

export function ArticleDiscountRow({
  row,
  selected,
  onToggle,
  onPercentChange,
  onFinalChange,
  onRemove,
}: {
  row: PromotionArticleRow
  selected: boolean
  onToggle: () => void
  onPercentChange: (percent: number) => void
  onFinalChange: (finalPrice: number) => void
  onRemove: () => void
}) {
  const { t } = useTranslation('admin')
  const priced = pricedFromRow(row.originalPrice, row.discountType, row.value)
  const [percentDraft, setPercentDraft] = useState(String(priced.percent))
  const [finalDraft, setFinalDraft] = useState<number | null>(null)
  const displayFinal = finalDraft ?? priced.final
  const bad =
    finalDraft !== null && (Number.isNaN(finalDraft) || finalDraft > row.originalPrice || finalDraft < 0)

  useEffect(() => {
    setPercentDraft(String(priced.percent))
    setFinalDraft(null)
  }, [priced.percent, priced.final, row.articleId])

  return (
    <div
      className={clsx(
        'group grid grid-cols-[20px_minmax(0,1fr)_6.25rem_1.75rem] items-center gap-3.5 rounded-[var(--radius-md)] px-2 py-3 transition-colors min-[701px]:grid-cols-[20px_minmax(0,1fr)_7.5rem_1.375rem_8.125rem_1.75rem]',
        selected ? 'bg-[var(--color-surface)]' : 'hover:bg-[color-mix(in_srgb,var(--color-surface)_70%,transparent)]',
      )}
    >
      <input
        type="checkbox"
        checked={selected}
        onChange={onToggle}
        aria-label={row.name}
        className="size-5 accent-[var(--color-text)]"
      />

      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-[var(--color-text)]">{row.name}</p>
        <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{fmt(row.originalPrice)}</p>
      </div>

      <PillInput
        value={percentDraft}
        min={0}
        max={100}
        step="0.01"
        aria-label={t('discountPercent')}
        onChange={(e) => {
          setPercentDraft(e.target.value)
          const n = Number(e.target.value)
          if (Number.isFinite(n)) onPercentChange(clamp(n, 0, 100))
        }}
      />

      <div className="hidden text-center text-[var(--color-border-strong)] min-[701px]:block" aria-hidden="true">
        →
      </div>

      <div className="hidden text-right min-[701px]:block">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={Number.isNaN(displayFinal) ? '' : displayFinal}
          aria-label={t('finalPrice')}
          aria-invalid={bad || undefined}
          onChange={(e) => {
            setFinalDraft(e.target.value === '' ? Number.NaN : Number(e.target.value))
          }}
          onBlur={() => {
            if (finalDraft !== null && !bad) onFinalChange(finalDraft)
            setFinalDraft(null)
          }}
          className={clsx(
            'h-10 w-full rounded-[var(--radius-md)] border border-transparent bg-transparent px-2 text-right text-base font-bold tabular-nums outline-none [appearance:textfield] hover:border-[var(--color-border)] hover:bg-[var(--color-bg-elevated)] focus-visible:border-[var(--color-text)] focus-visible:bg-[var(--color-bg-elevated)] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
            bad && 'border-[var(--color-danger)] text-[var(--color-danger)]',
          )}
        />
        <p className="pr-2 text-[0.6875rem] font-semibold text-[var(--color-success,var(--color-accent))]">
          −{fmt(priced.amount)}
        </p>
      </div>

      <button
        type="button"
        aria-label={t('removeArticleNamed', { name: row.name })}
        onClick={onRemove}
        className="inline-flex size-7 items-center justify-center rounded-[var(--radius-sm)] text-lg text-[var(--color-border-strong)] opacity-100 transition-opacity hover:bg-[color-mix(in_srgb,var(--color-danger)_12%,transparent)] hover:text-[var(--color-danger)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-text)] min-[701px]:opacity-0 min-[701px]:group-hover:opacity-100"
      >
        ×
      </button>
    </div>
  )
}

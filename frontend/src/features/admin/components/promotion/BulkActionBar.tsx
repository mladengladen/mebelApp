import { useTranslation } from 'react-i18next'

export function BulkActionBar({
  count,
  percent,
  onPercentChange,
  onApply,
  onRemove,
}: {
  count: number
  percent: string
  onPercentChange: (v: string) => void
  onApply: () => void
  onRemove: () => void
}) {
  const { t } = useTranslation('admin')
  if (count === 0) return null

  return (
    <div className="mt-2.5 flex animate-[fade-in_0.15s_ease] flex-wrap items-center gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-text)] px-2 py-2 pl-4 text-sm text-[var(--color-primary-contrast)]">
      <b className="font-semibold">{t('selectedCount', { count })}</b>
      <span className="flex-1" />
      <label className="inline-flex h-[34px] items-center rounded-[var(--radius-sm)] bg-white/12 px-2.5">
        <span className="sr-only">{t('discountPercent')}</span>
        <input
          type="number"
          min={0}
          max={100}
          value={percent}
          onChange={(e) => onPercentChange(e.target.value)}
          className="w-9 bg-transparent text-right text-sm font-semibold text-[var(--color-primary-contrast)] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="ml-0.5 text-sm">%</span>
      </label>
      <button
        type="button"
        onClick={onApply}
        className="h-[34px] rounded-[var(--radius-sm)] bg-[var(--color-bg-elevated)] px-3.5 text-[0.8125rem] font-semibold text-[var(--color-text)]"
      >
        {t('applyGroupDiscount')}
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="h-[34px] rounded-[var(--radius-sm)] bg-transparent px-3.5 text-[0.8125rem] font-semibold text-[#ff9f93]"
      >
        {t('common:remove')}
      </button>
    </div>
  )
}

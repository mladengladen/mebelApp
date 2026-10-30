import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { fmt } from './promotionPricing'

export function StickyFormFooter({
  avgPercent,
  totalSave,
  hasItems,
  saving,
  canSave,
  onCancel,
}: {
  avgPercent: number
  totalSave: number
  hasItems: boolean
  saving: boolean
  canSave: boolean
  onCancel: () => void
}) {
  const { t } = useTranslation('admin')

  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_88%,transparent)] px-4 py-3.5 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4">
        <p className="min-w-0 flex-1 text-[0.8125rem] text-[var(--color-text-muted)]" aria-live="polite">
          {hasItems ? (
            <>
              {t('promoSummaryPrefix')}{' '}
              <b className="font-semibold text-[var(--color-text)]">{avgPercent.toFixed(1)}%</b>{' '}
              {t('promoSummaryMid')}{' '}
              <b className="font-semibold text-[var(--color-text)]">{fmt(totalSave)}</b>
            </>
          ) : null}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>
            {t('cancelEdit')}
          </Button>
          <Button type="submit" disabled={saving || !canSave}>
            {saving ? t('saving') : t('save')}
          </Button>
        </div>
      </div>
    </div>
  )
}

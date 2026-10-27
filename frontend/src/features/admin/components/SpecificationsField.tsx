import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { newKey, type SpecRow } from './articleFormTypes'

/** Specifications: free label / value rows (the API's `attributes`), shown under the article. */
export function SpecificationsField({
  rows,
  onChange,
  disabled,
}: {
  rows: SpecRow[]
  onChange: (rows: SpecRow[]) => void
  disabled?: boolean
}) {
  const { t } = useTranslation('admin')

  function patch(rowKey: string, change: Partial<SpecRow>) {
    onChange(rows.map((r) => (r.rowKey === rowKey ? { ...r, ...change } : r)))
  }

  return (
    <fieldset className="space-y-3">
      <legend className="font-medium">{t('specifications')}</legend>
      <p className="text-sm text-[var(--color-text-muted)]">{t('specificationsHint')}</p>
      {rows.map((row, i) => (
        <div key={row.rowKey} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <label className="block text-xs font-medium tracking-wide text-[var(--color-text-soft)]">
            <span className="mb-2 block">{t('specLabel')}</span>
            <Input
              value={row.key}
              disabled={disabled}
              placeholder={t('specLabelPlaceholder')}
              onChange={(e) => patch(row.rowKey, { key: e.target.value })}
            />
          </label>
          <label className="block text-xs font-medium tracking-wide text-[var(--color-text-soft)]">
            <span className="mb-2 block">{t('specValue')}</span>
            <Input
              value={row.value}
              disabled={disabled}
              placeholder={t('specValuePlaceholder')}
              onChange={(e) => patch(row.rowKey, { value: e.target.value })}
            />
          </label>
          <Button
            type="button"
            variant="ghost"
            disabled={disabled}
            aria-label={t('removeSpec', { n: i + 1 })}
            onClick={() => onChange(rows.filter((r) => r.rowKey !== row.rowKey))}
          >
            {t('delete')}
          </Button>
        </div>
      ))}
      <Button type="button" variant="secondary" disabled={disabled} onClick={() => onChange([...rows, { rowKey: newKey('spec'), key: '', value: '' }])}>
        {t('addSpec')}
      </Button>
    </fieldset>
  )
}

import { useTranslation } from 'react-i18next'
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
    <section className="af-card">
      <div className="af-ct">
        <div>
          <h2>{t('specifications')}</h2>
          <p>{t('specificationsHint')}</p>
        </div>
      </div>
      {rows.map((row, i) => (
        <div key={row.rowKey} className="af-srow">
          <input
            className="af-inp"
            value={row.key}
            disabled={disabled}
            placeholder={t('specLabelPlaceholder')}
            aria-label={t('specLabel')}
            onChange={(e) => patch(row.rowKey, { key: e.target.value })}
          />
          <input
            className="af-inp"
            value={row.value}
            disabled={disabled}
            placeholder={t('specValuePlaceholder')}
            aria-label={t('specValue')}
            onChange={(e) => patch(row.rowKey, { value: e.target.value })}
          />
          <button
            type="button"
            className="af-x"
            disabled={disabled}
            aria-label={t('removeSpec', { n: i + 1 })}
            onClick={() => onChange(rows.filter((r) => r.rowKey !== row.rowKey))}
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        className="af-btn"
        disabled={disabled}
        onClick={() => onChange([...rows, { rowKey: newKey('spec'), key: '', value: '' }])}
      >
        {t('addSpec')}
      </button>
    </section>
  )
}

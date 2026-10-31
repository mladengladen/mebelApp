import { useTranslation } from 'react-i18next'
import { newKey, type SpecRow } from './articleFormTypes'

/** Specifications: bilingual label / value rows (the API's `attributes`), shown under the article. */
export function SpecificationsField({
  rows,
  onChange,
  lang,
  onLangChange,
  onMkBlur,
  disabled,
}: {
  rows: SpecRow[]
  onChange: (rows: SpecRow[]) => void
  lang: 'mk' | 'en'
  onLangChange: (lang: 'mk' | 'en') => void
  onMkBlur: (mk: string, en: string, setEn: (v: string) => void) => void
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
        <div className="af-tabs" role="group" aria-label={t('languageToggle')}>
          {(['mk', 'en'] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => onLangChange(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      {rows.map((row, i) => {
        const keyValue = lang === 'mk' ? row.key : row.keyEn
        const valueValue = lang === 'mk' ? row.value : row.valueEn
        return (
          <div key={row.rowKey} className="af-srow">
            <input
              className="af-inp"
              value={keyValue}
              disabled={disabled}
              placeholder={t('specLabelPlaceholder')}
              aria-label={`${t('specLabel')} (${lang.toUpperCase()})`}
              onChange={(e) => {
                const v = e.target.value
                patch(row.rowKey, lang === 'mk' ? { key: v } : { keyEn: v })
              }}
              onBlur={() => {
                if (lang === 'mk') {
                  onMkBlur(row.key, row.keyEn, (v) => patch(row.rowKey, { keyEn: v }))
                }
              }}
            />
            <input
              className="af-inp"
              value={valueValue}
              disabled={disabled}
              placeholder={t('specValuePlaceholder')}
              aria-label={`${t('specValue')} (${lang.toUpperCase()})`}
              onChange={(e) => {
                const v = e.target.value
                patch(row.rowKey, lang === 'mk' ? { value: v } : { valueEn: v })
              }}
              onBlur={() => {
                if (lang === 'mk') {
                  onMkBlur(row.value, row.valueEn, (v) => patch(row.rowKey, { valueEn: v }))
                }
              }}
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
        )
      })}
      <button
        type="button"
        className="af-btn"
        disabled={disabled}
        onClick={() =>
          onChange([...rows, { rowKey: newKey('spec'), key: '', keyEn: '', value: '', valueEn: '' }])
        }
      >
        {t('addSpec')}
      </button>
    </section>
  )
}

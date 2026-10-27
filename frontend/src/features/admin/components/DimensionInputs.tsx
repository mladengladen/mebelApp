import { useTranslation } from 'react-i18next'
import { Input } from '../../../components/ui/Input'

export type DimensionValues = { width: string; height: string; depth: string }

const FIELDS = ['width', 'height', 'depth'] as const

/** Width / Height / Depth in cm (labels follow the language: Ширина / Висина / Длабочина). */
export function DimensionInputs({
  value,
  onChange,
  idPrefix,
}: {
  value: DimensionValues
  onChange: (patch: Partial<DimensionValues>) => void
  idPrefix: string
}) {
  const { t } = useTranslation('admin')
  return (
    <div className="grid grid-cols-3 gap-2">
      {FIELDS.map((field) => (
        <div key={field}>
          <label htmlFor={`${idPrefix}-${field}`} className="mb-2 block text-xs font-medium tracking-wide text-[var(--color-text-soft)]">
            {t(field)}
          </label>
          <div className="relative">
            <Input
              id={`${idPrefix}-${field}`}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.1"
              value={value[field]}
              onChange={(e) => onChange({ [field]: e.target.value })}
              className="pr-10"
            />
            <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--color-text-muted)]">
              cm
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

import { useId } from 'react'
import type { RangeDto } from '../../types/catalog'

/**
 * A min / max filter as two typed fields; empty means "no limit". The scope's real range shows
 * as the placeholders. The unit lives in the section title ("Price (MKD)", "Dimensions (cm)").
 */
export function RangeFilter({
  bounds,
  minValue,
  maxValue,
  minLabel,
  maxLabel,
  onChange,
}: {
  bounds: RangeDto
  minValue: string
  maxValue: string
  minLabel: string
  maxLabel: string
  onChange: (min: string, max: string) => void
}) {
  const id = useId()
  const lo = bounds.min != null ? String(Math.floor(bounds.min)) : ''
  const hi = bounds.max != null ? String(Math.ceil(bounds.max)) : ''

  const field = (key: 'min' | 'max', label: string, value: string, placeholder: string, set: (v: string) => void) => (
    <label htmlFor={`${id}-${key}`} className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="text-xs text-[var(--color-text-muted)]">{label}</span>
      <span className="flex h-12 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 transition-colors duration-[var(--duration-fast)] focus-within:border-[var(--color-text)] focus-within:ring-1 focus-within:ring-[var(--color-text)] hover:border-[var(--color-text-soft)]">
        <input
          id={`${id}-${key}`}
          value={value}
          onChange={(e) => set(e.target.value)}
          inputMode="decimal"
          placeholder={placeholder}
          // The box border + ring is the focus indicator, so the global outline is overridden.
          className="h-full w-full min-w-0 bg-transparent text-base tabular-nums text-[var(--color-text)] outline-none! placeholder:text-[var(--color-text-muted)]"
        />
      </span>
    </label>
  )

  return (
    <div className="flex items-end gap-2">
      {field('min', minLabel, minValue, lo, (v) => onChange(v, maxValue))}
      <span aria-hidden="true" className="flex h-12 shrink-0 items-center text-[var(--color-text-muted)]">
        –
      </span>
      {field('max', maxLabel, maxValue, hi, (v) => onChange(minValue, v))}
    </div>
  )
}

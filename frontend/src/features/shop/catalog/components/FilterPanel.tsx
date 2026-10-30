import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Disclosure } from '../../../../components/ui/Disclosure'
import { Input } from '../../../../components/ui/Input'
import { OptionChip } from '../../../../components/ui/OptionChip'
import type { FilterOption, FilterOptionsDto, RangeDto } from '../../types/catalog'
import { DIMENSIONS, type CatalogFilters, type Dimension } from '../hooks/useCatalogQuery'

const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

/** A range filter is only worth showing when the scope has a real span (min and max differ). */
const hasSpan = (r: RangeDto) => r.min != null && r.max != null && r.min !== r.max

/** Prices are always present; hide the group only when every article costs the same. */
const priceHasChoice = (r: RangeDto) => (r.min == null && r.max == null) || hasSpan(r)

const cap = (d: Dimension) => d.charAt(0).toUpperCase() + d.slice(1)

/**
 * Filter form with a local draft; nothing changes until it is submitted (Apply).
 * Groups that offer no real choice for the current category are hidden: fewer than two colors,
 * or a range where min equals max. The parent remounts it (via `key`) when the URL filters
 * or the category change, which resets the draft.
 */
export function FilterPanel({
  formId,
  initial,
  options,
  onApply,
}: {
  formId: string
  initial: CatalogFilters
  options: FilterOptionsDto
  onApply: (filters: CatalogFilters) => void
}) {
  const { t } = useTranslation('catalog')
  const [draft, setDraft] = useState(initial)

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    onApply(draft)
  }

  return (
    <form id={formId} onSubmit={onSubmit} aria-label={t('filters')}>
      {priceHasChoice(options.price) ? (
        <Disclosure title={t('price')} defaultOpen>
          <RangeInputs
            minLabel={t('minPrice')}
            maxLabel={t('maxPrice')}
            minValue={draft.minPrice}
            maxValue={draft.maxPrice}
            minPlaceholder={options.price.min != null ? String(options.price.min) : 'MKD'}
            maxPlaceholder={options.price.max != null ? String(options.price.max) : 'MKD'}
            inputMode="decimal"
            onMin={(v) => setDraft((d) => ({ ...d, minPrice: v }))}
            onMax={(v) => setDraft((d) => ({ ...d, maxPrice: v }))}
          />
        </Disclosure>
      ) : null}

      <OptionGroup
        title={t('colors')}
        options={options.colors}
        selected={draft.colorIds}
        defaultOpen={initial.colorIds.length > 0}
        onToggle={(id) => setDraft((d) => ({ ...d, colorIds: toggle(d.colorIds, id) }))}
      />

      {DIMENSIONS.filter((d) => hasSpan(options[d])).map((d) => {
        const minKey = `min${cap(d)}` as const
        const maxKey = `max${cap(d)}` as const
        const range = options[d]
        return (
          <Disclosure key={d} title={`${t(d)} (cm)`} defaultOpen={Boolean(initial[minKey] || initial[maxKey])}>
            <RangeInputs
              minLabel={t('minValue')}
              maxLabel={t('maxValue')}
              minValue={draft[minKey]}
              maxValue={draft[maxKey]}
              minPlaceholder={String(range.min)}
              maxPlaceholder={String(range.max)}
              inputMode="decimal"
              suffix="cm"
              onMin={(v) => setDraft((s) => ({ ...s, [minKey]: v }))}
              onMax={(v) => setDraft((s) => ({ ...s, [maxKey]: v }))}
            />
          </Disclosure>
        )
      })}
    </form>
  )
}

function RangeInputs({
  minLabel,
  maxLabel,
  minValue,
  maxValue,
  minPlaceholder,
  maxPlaceholder,
  inputMode,
  suffix,
  onMin,
  onMax,
}: {
  minLabel: string
  maxLabel: string
  minValue: string
  maxValue: string
  minPlaceholder: string
  maxPlaceholder: string
  inputMode: 'decimal' | 'numeric'
  suffix?: string
  onMin: (value: string) => void
  onMax: (value: string) => void
}) {
  const field = (label: string, value: string, placeholder: string, onChange: (v: string) => void) => (
    <label className="space-y-2 text-xs text-[var(--color-text-muted)]">
      <span className="block">{label}</span>
      <span className="relative block">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          inputMode={inputMode}
          placeholder={placeholder}
          className={suffix ? 'pr-10' : undefined}
        />
        {suffix ? (
          <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--color-text-muted)]">
            {suffix}
          </span>
        ) : null}
      </span>
    </label>
  )
  return (
    <div className="grid grid-cols-2 gap-3">
      {field(minLabel, minValue, minPlaceholder, onMin)}
      {field(maxLabel, maxValue, maxPlaceholder, onMax)}
    </div>
  )
}

function OptionGroup({
  title,
  options,
  selected,
  defaultOpen,
  onToggle,
}: {
  title: string
  options: FilterOption[]
  selected: number[]
  defaultOpen: boolean
  onToggle: (id: number) => void
}) {
  // One value is not a choice: skip the group.
  if (options.length < 2) return null
  const count = options.filter((o) => selected.includes(o.id)).length
  return (
    <Disclosure title={count > 0 ? `${title} (${count})` : title} defaultOpen={defaultOpen}>
      <div className="flex flex-wrap gap-2" role="group" aria-label={title}>
        {options.map((o) => (
          <OptionChip key={o.id} selected={selected.includes(o.id)} hexCode={o.hexCode} onClick={() => onToggle(o.id)}>
            {o.name}
          </OptionChip>
        ))}
      </div>
    </Disclosure>
  )
}

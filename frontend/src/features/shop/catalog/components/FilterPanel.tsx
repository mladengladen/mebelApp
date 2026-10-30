import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { FilterOption, FilterOptionsDto, RangeDto } from '../../types/catalog'
import { DIMENSIONS, type CatalogFilters, type Dimension } from '../hooks/useCatalogQuery'
import { FilterSection } from './FilterSection'
import { RangeFilter } from './RangeFilter'
import { SwatchChip } from './SwatchChip'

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

  const dimensions = DIMENSIONS.filter((d) => hasSpan(options[d])).map((d) => ({
    d,
    minKey: `min${cap(d)}` as const,
    maxKey: `max${cap(d)}` as const,
  }))
  const priceSet = Number(Boolean(draft.minPrice)) + Number(Boolean(draft.maxPrice))

  return (
    <form id={formId} onSubmit={onSubmit} aria-label={t('filters')}>
      {priceHasChoice(options.price) ? (
        <FilterSection title={`${t('price')} (MKD)`} count={priceSet} defaultOpen>
          <RangeFilter
            bounds={options.price}
            minValue={draft.minPrice}
            maxValue={draft.maxPrice}
            minLabel={t('minPrice')}
            maxLabel={t('maxPrice')}
            onChange={(min, max) => setDraft((d) => ({ ...d, minPrice: min, maxPrice: max }))}
          />
        </FilterSection>
      ) : null}

      <ColorGroup
        title={t('colors')}
        options={options.colors}
        selected={draft.colorIds}
        defaultOpen={initial.colorIds.length > 0}
        onToggle={(id) => setDraft((d) => ({ ...d, colorIds: toggle(d.colorIds, id) }))}
      />

      {dimensions.length > 0 ? (
        <FilterSection
          title={`${t('dimensions')} (cm)`}
          count={dimensions.reduce((n, d) => n + Number(Boolean(draft[d.minKey])) + Number(Boolean(draft[d.maxKey])), 0)}
          defaultOpen={dimensions.some((d) => initial[d.minKey] || initial[d.maxKey])}
        >
          {/* Width, height and depth share one group; each keeps its own Min / Max fields. */}
          <div className="space-y-5">
            {dimensions.map(({ d, minKey, maxKey }) => (
              <div key={d} role="group" aria-labelledby={`dim-${formId}-${d}`} className="space-y-2">
                <p id={`dim-${formId}-${d}`} className="text-xs font-medium text-[var(--color-text-soft)]">
                  {t(d)}
                </p>
                <RangeFilter
                  bounds={options[d]}
                  minValue={draft[minKey]}
                  maxValue={draft[maxKey]}
                  minLabel={t('minValue')}
                  maxLabel={t('maxValue')}
                  onChange={(min, max) => setDraft((s) => ({ ...s, [minKey]: min, [maxKey]: max }))}
                />
              </div>
            ))}
          </div>
        </FilterSection>
      ) : null}
    </form>
  )
}

function ColorGroup({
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
    <FilterSection title={title} count={count} defaultOpen={defaultOpen}>
      <div className="flex flex-wrap gap-2" role="group" aria-label={title}>
        {options.map((o) => (
          <SwatchChip key={o.id} selected={selected.includes(o.id)} hexCode={o.hexCode} onClick={() => onToggle(o.id)}>
            {o.name}
          </SwatchChip>
        ))}
      </div>
    </FilterSection>
  )
}

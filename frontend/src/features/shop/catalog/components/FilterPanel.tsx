import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Checkbox } from '../../../../components/ui/Checkbox'
import { Disclosure } from '../../../../components/ui/Disclosure'
import { Input } from '../../../../components/ui/Input'
import { OptionChip } from '../../../../components/ui/OptionChip'
import type { FilterOption, FilterOptionsDto } from '../../types/catalog'
import type { CatalogFilters } from '../hooks/useCatalogQuery'

const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

/**
 * Filter form with a local draft; nothing changes until it is submitted (Apply).
 * The parent remounts it (via `key`) when the URL filters change, which resets the draft.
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
      <Disclosure title={t('price')} defaultOpen>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-2 text-xs text-[var(--color-text-muted)]">
            <span className="block">{t('minPrice')}</span>
            <Input
              value={draft.minPrice}
              onChange={(e) => setDraft((d) => ({ ...d, minPrice: e.target.value }))}
              inputMode="decimal"
              placeholder="MKD"
            />
          </label>
          <label className="space-y-2 text-xs text-[var(--color-text-muted)]">
            <span className="block">{t('maxPrice')}</span>
            <Input
              value={draft.maxPrice}
              onChange={(e) => setDraft((d) => ({ ...d, maxPrice: e.target.value }))}
              inputMode="decimal"
              placeholder="MKD"
            />
          </label>
        </div>
      </Disclosure>

      <Disclosure title={t('availability')} defaultOpen>
        <Checkbox label={t('inStockOnly')} checked={draft.inStock} onChange={(e) => setDraft((d) => ({ ...d, inStock: e.target.checked }))} />
      </Disclosure>

      <OptionGroup
        title={t('colors')}
        options={options.colors}
        selected={draft.colorIds}
        onToggle={(id) => setDraft((d) => ({ ...d, colorIds: toggle(d.colorIds, id) }))}
      />
      <OptionGroup
        title={t('sizes')}
        options={options.sizes}
        selected={draft.sizeIds}
        onToggle={(id) => setDraft((d) => ({ ...d, sizeIds: toggle(d.sizeIds, id) }))}
      />
      <OptionGroup
        title={t('angles')}
        options={options.angles}
        selected={draft.angleIds}
        onToggle={(id) => setDraft((d) => ({ ...d, angleIds: toggle(d.angleIds, id) }))}
      />
    </form>
  )
}

function OptionGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string
  options: FilterOption[]
  selected: number[]
  onToggle: (id: number) => void
}) {
  if (!options.length) return null
  const count = options.filter((o) => selected.includes(o.id)).length
  return (
    <Disclosure title={count > 0 ? `${title} (${count})` : title} defaultOpen>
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

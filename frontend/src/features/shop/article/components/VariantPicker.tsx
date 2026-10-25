import { OptionChip } from '../../../../components/ui/OptionChip'
import type { FilterOption } from '../../types/catalog'

/** One option group (color, size, or angle). The chosen value's name is shown next to the label. */
export function VariantPicker({
  label,
  options,
  chosenId,
  isAvailable,
  onChoose,
}: {
  label: string
  options: FilterOption[]
  chosenId: number | null
  isAvailable: (id: number) => boolean
  onChoose: (id: number) => void
}) {
  if (!options.length) return null
  const chosen = options.find((o) => o.id === chosenId)

  return (
    <fieldset className="space-y-3">
      <legend className="flex items-baseline gap-2">
        <span className="eyebrow">{label}</span>
        {chosen ? <span className="text-sm text-[var(--color-text-muted)]">{chosen.name}</span> : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <OptionChip
            key={o.id}
            selected={chosenId === o.id}
            hexCode={o.hexCode}
            disabled={!isAvailable(o.id)}
            onClick={() => onChoose(o.id)}
          >
            {o.name}
          </OptionChip>
        ))}
      </div>
    </fieldset>
  )
}

import { OptionChip } from '../../../../components/ui/OptionChip'

export type PickerOption<T extends number | string> = { id: T; name: string; hexCode?: string | null }

/** One option group (color, dimensions or fabric). The chosen value's name is shown next to the label. */
export function VariantPicker<T extends number | string>({
  label,
  options,
  chosenId,
  isAvailable,
  onChoose,
  required,
}: {
  label: string
  options: PickerOption<T>[]
  chosenId: T | null
  isAvailable?: (id: T) => boolean
  onChoose: (id: T) => void
  required?: boolean
}) {
  if (!options.length) return null
  const chosen = options.find((o) => o.id === chosenId)

  return (
    <fieldset className="space-y-3">
      <legend className="flex items-baseline gap-2">
        <span className="eyebrow">
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-0.5 text-[var(--color-accent)]">
              *
            </span>
          ) : null}
        </span>
        {chosen ? <span className="text-sm text-[var(--color-text-muted)]">{chosen.name}</span> : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <OptionChip
            key={o.id}
            selected={chosenId === o.id}
            hexCode={o.hexCode}
            disabled={isAvailable ? !isAvailable(o.id) : false}
            onClick={() => onChoose(o.id)}
          >
            {o.name}
          </OptionChip>
        ))}
      </div>
    </fieldset>
  )
}

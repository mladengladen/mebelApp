import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../../../../components/ui/Icon'
import type { FabricOption } from '../../types/catalog'

type FabricContext = { material: string | null; fabricColor: string | null; color: string | null }

/**
 * Compact fabric-color swatches. Hover/focus shows fabric color, fabric material and color.
 */
export function FabricPicker({
  options,
  chosenId,
  fabricContext,
  onChoose,
}: {
  options: FabricOption[]
  chosenId: number | null
  fabricContext: (id: number) => FabricContext
  onChoose: (id: number) => void
}) {
  const { t } = useTranslation('catalog')
  if (!options.length) return null
  const chosen = options.find((o) => o.id === chosenId)

  return (
    <fieldset className="space-y-3">
      <legend className="flex items-baseline gap-2">
        <span className="eyebrow">{t('fabric')}</span>
        {chosen ? <span className="text-sm text-[var(--color-text-muted)]">{chosen.name}</span> : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <FabricSwatch
            key={o.id}
            option={o}
            selected={chosenId === o.id}
            context={fabricContext(o.id)}
            onChoose={() => onChoose(o.id)}
          />
        ))}
      </div>
    </fieldset>
  )
}

function FabricSwatch({
  option,
  selected,
  context,
  onChoose,
}: {
  option: FabricOption
  selected: boolean
  context: FabricContext
  onChoose: () => void
}) {
  const { t } = useTranslation('catalog')
  const tipId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const preview = option.imageUrl
  const fabricColorName = context.fabricColor ?? option.name

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-pressed={selected}
        aria-describedby={open ? tipId : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={onChoose}
        className={clsx(
          'relative size-10 overflow-hidden rounded-[var(--radius-sm)] border transition-[border-color,box-shadow] duration-[var(--duration-normal)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-text)] sm:size-11',
          selected
            ? 'border-[var(--color-text)] shadow-[inset_0_0_0_1px_var(--color-text)]'
            : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]',
        )}
        style={!preview && option.hexCode ? { backgroundColor: option.hexCode } : undefined}
      >
        {preview ? (
          <img src={preview} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
        ) : null}
        {selected ? (
          <span className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-text)_35%,transparent)]">
            <Icon name="check" size={14} className="text-[var(--color-bg)]" />
          </span>
        ) : null}
        <span className="sr-only">{option.name}</span>
      </button>

      {open ? (
        <div
          id={tipId}
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(100%+0.5rem)] left-1/2 z-[var(--z-drawer)] w-48 -translate-x-1/2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 shadow-[var(--shadow-md)]"
        >
          <dl className="space-y-1.5 text-xs">
            <div className="flex gap-2">
              <dt className="shrink-0 text-[var(--color-text-muted)]">{t('color')}</dt>
              <dd className="min-w-0 text-[var(--color-text-soft)]">{context.color ?? '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0 text-[var(--color-text-muted)]">{t('material')}</dt>
              <dd className="min-w-0 text-[var(--color-text-soft)]">{context.material ?? '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0 text-[var(--color-text-muted)]">{t('fabric')}</dt>
              <dd className="min-w-0 text-[var(--color-text-soft)]">{fabricColorName}</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  )
}

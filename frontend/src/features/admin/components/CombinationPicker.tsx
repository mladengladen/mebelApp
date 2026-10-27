import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import {
  comboKey,
  comboLabel,
  sameCombo,
  type ComboAxis,
  type NamedOption,
  type VariantDraft,
} from './articleFormTypes'

/**
 * Fabric material / fabric color / color combination field.
 * Each axis is a searchable multi-select; Done applies the cartesian product
 * (first combo updates this variant, extras are returned for new rows).
 */
export function CombinationPicker({
  value,
  fabricMaterials,
  fabrics,
  colors,
  siblings,
  variantIndex,
  error,
  disabled,
  onChange,
}: {
  value: ComboAxis
  fabricMaterials: NamedOption[]
  fabrics: NamedOption[]
  colors: NamedOption[]
  siblings: VariantDraft[]
  variantIndex: number
  error?: string | null
  disabled?: boolean
  /** One or more combinations (cartesian product of selected axis values). */
  onChange: (next: ComboAxis[]) => void
}) {
  const { t } = useTranslation('admin')
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [fabricMaterialIds, setFabricMaterialIds] = useState<(number | null)[]>([])
  const [fabricIds, setFabricIds] = useState<(number | null)[]>([])
  const [colorIds, setColorIds] = useState<(number | null)[]>([])

  useEffect(() => {
    if (!open) return
    setFabricMaterialIds(value.fabricMaterialId != null ? [value.fabricMaterialId] : fabricMaterials.length ? [] : [null])
    setFabricIds(value.fabricId != null ? [value.fabricId] : fabrics.length ? [] : [null])
    setColorIds(value.colorId != null ? [value.colorId] : colors.length ? [] : [])
  }, [open, value, fabricMaterials.length, fabrics.length, colors.length])

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const showFabricMaterial = fabricMaterials.length > 0
  const showFabric = fabrics.length > 0
  const showColor = colors.length > 0

  const products = useMemo(() => {
    const mats = showFabricMaterial
      ? fabricMaterialIds.length
        ? fabricMaterialIds
        : ([] as (number | null)[])
      : [null]
    const fabs = showFabric ? (fabricIds.length ? fabricIds : []) : [null]
    const cols = showColor ? (colorIds.length ? colorIds : []) : [null]
    if ((showFabricMaterial && !mats.length) || (showFabric && !fabs.length) || (showColor && !cols.length)) {
      return [] as ComboAxis[]
    }
    const out: ComboAxis[] = []
    for (const fabricMaterialId of mats) {
      for (const fabricId of fabs) {
        for (const colorId of cols) {
          out.push({ fabricMaterialId, fabricId, colorId })
        }
      }
    }
    return out
  }, [showFabricMaterial, showFabric, showColor, fabricMaterialIds, fabricIds, colorIds])

  const available = useMemo(
    () => products.filter((c) => !siblings.some((s) => sameCombo(s, c)) && !sameCombo(c, value)),
    [products, siblings, value],
  )
  // Keep the current combo if still selected, then add new ones.
  const toApply = useMemo(() => {
    const keepCurrent = products.find((c) => sameCombo(c, value))
    const rest = products.filter((c) => !siblings.some((s) => sameCombo(s, c)) && !sameCombo(c, value))
    if (keepCurrent) return [keepCurrent, ...rest]
    return rest.length ? rest : products.filter((c) => !siblings.some((s) => sameCombo(s, c)))
  }, [products, siblings, value])

  const usedCount = products.length - toApply.length
  const label = comboLabel(value, fabricMaterials, fabrics, colors) || '—'
  const colCount = [showFabricMaterial, showFabric, showColor].filter(Boolean).length
  const canApply = toApply.length > 0

  function applyDone() {
    if (!canApply) return
    onChange(toApply)
    setOpen(false)
  }

  return (
    <div ref={rootRef} className="relative space-y-1">
      <span className="block text-sm text-[var(--color-text)]">{t('combination')}</span>
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={clsx(
          'flex min-h-11 w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border bg-[var(--color-bg-elevated)] px-3 text-left text-sm',
          error ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)]',
          disabled && 'opacity-60',
        )}
      >
        <span className={label === '—' ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'}>{label}</span>
        <span className="eyebrow text-[var(--color-text-muted)]">{open ? '▲' : '▼'}</span>
      </button>
      {error ? (
        <p role="alert" className="text-sm text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label={t('combination')}
          className="absolute left-0 right-0 z-20 mt-1 space-y-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 sm:p-4"
        >
          <div
            className={clsx(
              'grid gap-4',
              colCount >= 3 ? 'sm:grid-cols-3' : colCount === 2 ? 'sm:grid-cols-2' : 'grid-cols-1',
            )}
          >
            {showFabricMaterial ? (
              <AxisMultiColumn
                title={t('fabricMaterialsTitle')}
                options={fabricMaterials}
                value={fabricMaterialIds}
                allowNone
                onChange={setFabricMaterialIds}
                noneLabel={t('comboNone')}
                searchPlaceholder={t('comboSearch')}
              />
            ) : null}
            {showFabric ? (
              <AxisMultiColumn
                title={t('fabricColorsTitle')}
                options={fabrics}
                value={fabricIds}
                allowNone
                onChange={setFabricIds}
                noneLabel={t('comboNone')}
                searchPlaceholder={t('comboSearch')}
              />
            ) : null}
            {showColor ? (
              <AxisMultiColumn
                title={t('colorsTitle')}
                options={colors}
                value={colorIds}
                allowNone={false}
                onChange={setColorIds}
                noneLabel={t('comboNone')}
                searchPlaceholder={t('comboSearch')}
                swatch
              />
            ) : null}
          </div>

          {!showFabricMaterial && !showFabric && !showColor ? (
            <p className="text-sm text-[var(--color-text-muted)]">{t('comboNoOptions')}</p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3">
            <p className={clsx('text-sm', !canApply ? 'text-[var(--color-danger)]' : 'text-[var(--color-text-muted)]')}>
              {!products.length
                ? t('comboPickAtLeastOne')
                : canApply
                  ? usedCount > 0
                    ? t('comboWillCreateWithUsed', { count: toApply.length, used: usedCount })
                    : t('comboWillCreate', { count: toApply.length })
                  : t('comboAllUsed')}
            </p>
            <Button type="button" size="sm" disabled={!canApply} onClick={applyDone}>
              {t('comboDone')}
            </Button>
          </div>
        </div>
      ) : null}

      <span className="sr-only" data-combo-key={comboKey(value)} data-available={available.length}>
        {variantIndex}
      </span>
    </div>
  )
}

function AxisMultiColumn({
  title,
  options,
  value,
  allowNone,
  onChange,
  noneLabel,
  searchPlaceholder,
  swatch,
}: {
  title: string
  options: NamedOption[]
  value: (number | null)[]
  allowNone: boolean
  onChange: (next: (number | null)[]) => void
  noneLabel: string
  searchPlaceholder: string
  swatch?: boolean
}) {
  const [query, setQuery] = useState('')
  const selected = useMemo(() => new Set(value.map((v) => String(v))), [value])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows: { id: number | null; name: string; hexCode?: string | null }[] = [
      ...(allowNone ? [{ id: null as number | null, name: noneLabel }] : []),
      ...options.map((o) => ({ id: o.id as number | null, name: o.name, hexCode: o.hexCode })),
    ]
    if (!q) return rows
    return rows.filter((r) => r.name.toLowerCase().includes(q))
  }, [options, query, allowNone, noneLabel])

  function toggle(id: number | null) {
    const key = String(id)
    if (selected.has(key)) onChange(value.filter((v) => String(v) !== key))
    else onChange([...value, id])
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const next = e.key === 'ArrowDown' ? Math.min(filtered.length - 1, index + 1) : Math.max(0, index - 1)
    const el = e.currentTarget.parentElement?.parentElement?.querySelectorAll<HTMLButtonElement>('[data-axis-option]')[next]
    el?.focus()
  }

  return (
    <div className="space-y-2">
      <p className="eyebrow text-[var(--color-text-muted)]">{title}</p>
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={searchPlaceholder}
        className="min-h-10"
        aria-label={searchPlaceholder}
      />
      <ul className="max-h-48 space-y-1 overflow-auto">
        {filtered.map((row, i) => {
          const isOn = selected.has(String(row.id))
          return (
            <li key={row.id ?? 'none'}>
              <button
                type="button"
                data-axis-option
                aria-pressed={isOn}
                onKeyDown={(e) => onKeyDown(e, i)}
                onClick={() => toggle(row.id)}
                className={clsx(
                  'flex min-h-11 w-full items-center gap-2 rounded-[var(--radius-sm)] border px-2 text-left text-sm',
                  isOn
                    ? 'border-[var(--color-text)] bg-[var(--color-surface)]'
                    : 'border-transparent hover:border-[var(--color-border)]',
                )}
              >
                {swatch && row.hexCode ? (
                  <span
                    className="size-4 shrink-0 rounded-full border border-[var(--color-border-strong)]"
                    style={{ background: row.hexCode }}
                  />
                ) : null}
                <span className="min-w-0 flex-1 truncate">{row.name}</span>
                {isOn ? <span aria-hidden="true">✓</span> : null}
              </button>
            </li>
          )
        })}
        {!filtered.length ? <li className="px-2 py-2 text-sm text-[var(--color-text-muted)]">—</li> : null}
      </ul>
    </div>
  )
}

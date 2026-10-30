import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { NamedOption } from '../articleFormTypes'

function Dot({ hex }: { hex?: string | null }) {
  if (!hex) return null
  return <i className="af-dot" style={{ background: hex }} aria-hidden="true" />
}

function toggleIn(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
}

function PickerPopover({
  options,
  value,
  onChange,
  disabled,
}: {
  options: NamedOption[]
  value: number[]
  onChange: (next: number[]) => void
  disabled?: boolean
}) {
  const { t } = useTranslation('admin')
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const searchId = useId()
  const list = options.filter((o) => o.name.toLowerCase().includes(q.trim().toLowerCase()))
  const visibleIds = list.map((o) => o.id)
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => value.includes(id))

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  function selectAllVisible() {
    const next = new Set(value)
    for (const id of visibleIds) next.add(id)
    onChange([...next])
  }

  function unselectAllVisible() {
    const hide = new Set(visibleIds)
    onChange(value.filter((id) => !hide.has(id)))
  }

  return (
    <div className="af-pw" ref={rootRef}>
      <button type="button" className="af-add" disabled={disabled} onClick={() => setOpen((o) => !o)}>
        {t('poolAdd')}
      </button>
      {open ? (
        <>
          <div className="af-bd" onMouseDown={() => setOpen(false)} aria-hidden="true" />
          <div className="af-pop" role="dialog" aria-label={t('poolAdd')}>
            <label className="sr-only" htmlFor={searchId}>
              {t('comboSearch')}
            </label>
            <input
              id={searchId}
              className="af-inp"
              placeholder={t('comboSearch')}
              value={q}
              autoFocus
              onChange={(e) => setQ(e.target.value)}
            />
            {list.length > 0 ? (
              <div className="af-pool-actions">
                <button
                  type="button"
                  className="af-btn t"
                  disabled={disabled || allVisibleSelected}
                  onClick={selectAllVisible}
                >
                  {t('poolSelectAll')}
                </button>
                <button
                  type="button"
                  className="af-btn t"
                  disabled={disabled || !visibleIds.some((id) => value.includes(id))}
                  onClick={unselectAllVisible}
                >
                  {t('poolUnselectAll')}
                </button>
              </div>
            ) : null}
            <div className="af-pl">
              {list.map((o) => (
                <label key={o.id} className="af-ck">
                  <input
                    type="checkbox"
                    className="af-check"
                    checked={value.includes(o.id)}
                    onChange={() => onChange(toggleIn(value, o.id))}
                  />
                  <Dot hex={o.hexCode} />
                  {o.name}
                </label>
              ))}
              {list.length === 0 ? <div className="af-empty">{t('poolNothingFound')}</div> : null}
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

export type PoolRow = {
  key: string
  label: string
  options: NamedOption[]
  value: number[]
  onChange: (next: number[]) => void
}

/** Four stacked materials/colors pool rows with chip + popover pickers. */
export function OptionPoolPicker({
  rows,
  note,
  disabled,
}: {
  rows: PoolRow[]
  note?: string
  disabled?: boolean
}) {
  const { t } = useTranslation('admin')

  return (
    <section className="af-card">
      <div className="af-ct">
        <div>
          <h2>{t('materialsAndColors')}</h2>
          <p>{t('materialsAndColorsHint')}</p>
        </div>
      </div>
      {rows.map((row) => {
        const selected = row.options.filter((o) => row.value.includes(o.id))
        return (
          <div className="af-prow" key={row.key}>
            <b>{row.label}</b>
            <div className="af-chips">
              {selected.length === 0 ? <span className="af-none">{t('poolNoneSelected')}</span> : null}
              {selected.map((o) => (
                <span className="af-chip" key={o.id}>
                  <Dot hex={o.hexCode} />
                  {o.name}
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={t('removeNamed', { name: o.name })}
                    onClick={() => row.onChange(row.value.filter((id) => id !== o.id))}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <PickerPopover options={row.options} value={row.value} onChange={row.onChange} disabled={disabled} />
          </div>
        )
      })}
      {note ? <p className="af-hint" style={{ marginTop: 14 }}>{note}</p> : null}
    </section>
  )
}

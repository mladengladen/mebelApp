import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'

export type AttributeTabId = 'materials' | 'fabricMaterials' | 'fabricColors' | 'colors'

type TabDef = { id: AttributeTabId; label: string; hint: string; panel: ReactNode }

/**
 * Single panel with MK/EN-style tabs for materials, fabric materials, fabric colors, and colors.
 * Only the active tab’s dropdown is shown.
 */
export function AttributeTabs({ tabs, disabled }: { tabs: TabDef[]; disabled?: boolean }) {
  const { t } = useTranslation('admin')
  const id = useId()
  const [picked, setPicked] = useState<AttributeTabId>(tabs[0]?.id ?? 'materials')
  const active = tabs.find((tab) => tab.id === picked) ?? tabs[0]
  if (!active) return null

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="font-medium">{t('articleAttributes')}</legend>
      <p className="text-sm text-[var(--color-text-muted)]">{active.hint}</p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <span className="text-xs font-medium tracking-wide text-[var(--color-text-soft)]">
          {active.label}
        </span>
        <div
          role="group"
          aria-label={t('attributeToggle')}
          className="inline-flex flex-wrap overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-strong)]"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active.id === tab.id}
              onClick={() => setPicked(tab.id)}
              className={clsx(
                'relative inline-flex min-h-11 items-center justify-center px-3 text-xs font-semibold tracking-wide',
                active.id === tab.id
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                  : 'text-[var(--color-text-soft)] hover:bg-[var(--color-surface)]',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      <div id={`${id}-panel`} role="tabpanel">
        {active.panel}
      </div>
    </fieldset>
  )
}

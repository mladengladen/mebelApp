import { useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useDialog } from '../../hooks/useDialog'
import { Icon } from './Icon'

/**
 * Panel for secondary tasks (e.g. catalog filters): a bottom sheet on phones and a
 * full-height panel from the left on larger screens. The footer stays pinned.
 */
export function Drawer({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const { t } = useTranslation('common')
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialog(panelRef, open, onClose)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[var(--z-modal)]">
      <div className="animate-fade-in absolute inset-0 bg-[var(--color-overlay)]" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="animate-sheet-in sm:animate-drawer-in-left absolute inset-x-0 bottom-0 flex max-h-[92svh] flex-col rounded-t-[var(--radius-lg)] bg-[var(--color-bg)] shadow-[var(--shadow-md)] outline-none sm:inset-y-0 sm:left-0 sm:right-auto sm:max-h-none sm:w-full sm:max-w-sm sm:rounded-none"
      >
        <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between border-b border-[var(--color-border)] px-6">
          <h2 id={titleId} className="text-[1.75rem] leading-none">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="-mr-3 inline-flex size-11 items-center justify-center rounded-[var(--radius-md)] hover:bg-[var(--color-surface)]"
          >
            <Icon name="close" size={22} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-2">{children}</div>
        {footer ? <div className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-6 py-4">{footer}</div> : null}
      </div>
    </div>
  )
}

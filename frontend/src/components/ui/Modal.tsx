import { useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useDialog } from '../../hooks/useDialog'
import { Icon } from './Icon'

export function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const { t } = useTranslation('common')
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialog(panelRef, open, onClose)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center sm:items-center sm:p-6">
      <div className="animate-fade-in absolute inset-0 bg-[var(--color-overlay)]" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="animate-sheet-in sm:animate-fade-up relative max-h-[92vh] w-full overflow-auto rounded-t-[var(--radius-lg)] bg-[var(--color-bg-elevated)] px-6 pb-8 pt-6 shadow-[var(--shadow-md)] outline-none sm:max-w-lg sm:rounded-[var(--radius-lg)] sm:px-8 sm:pt-8"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-[1.75rem] leading-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="-mr-2 -mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface)]"
          >
            <Icon name="close" size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

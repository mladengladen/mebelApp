import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useDialog } from '../../hooks/useDialog'
import { Icon } from './Icon'

export function Modal({
  open,
  title,
  children,
  onClose,
  size = 'md',
}: {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
  /** `lg` for editors that need room (image cropper). */
  size?: 'md' | 'lg'
}) {
  const { t } = useTranslation('common')
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialog(panelRef, open, onClose)

  if (!open || typeof document === 'undefined') return null

  // Portal to body so position:fixed is never trapped by a transformed/overflow ancestor in the page.
  return createPortal(
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 sm:p-6">
      <div className="animate-fade-in absolute inset-0 bg-[var(--color-overlay)]" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`animate-fade-up relative flex max-h-[min(92vh,56rem)] w-full flex-col overflow-hidden rounded-[var(--radius-lg)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)] outline-none ${size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 px-6 pt-6 sm:px-8 sm:pt-8">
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
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 pt-6 sm:px-8">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

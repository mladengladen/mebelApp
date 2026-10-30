import { useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '../ui/Icon'
import { useDialog } from '../../hooks/useDialog'
import { CategoryList } from './CategoryList'

/** The categories menu: a full-height panel from the left (the cart's mirror) with expandable subcategories. */
export function CategoryMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation(['catalog', 'common'])
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialog(panelRef, open, onClose)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[var(--z-drawer)]">
      <div className="animate-fade-in absolute inset-0 bg-[var(--color-overlay)]" aria-hidden="true" onClick={onClose} />
      <div
        ref={panelRef}
        id="category-menu"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="animate-drawer-in-left absolute inset-y-0 left-0 flex w-full flex-col bg-[var(--color-bg)] text-[var(--color-text)] shadow-[var(--shadow-md)] outline-none sm:max-w-[32rem]"
      >
        <div className="flex shrink-0 items-start justify-between gap-6 px-[var(--gutter)] pb-8 pt-8 sm:px-12 sm:pb-12 sm:pt-12">
          <h2 id={titleId} className="display-heading text-[length:var(--text-4xl)]">
            {t('catalog:categories')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:close')}
            className="-mr-3 -mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-full)] hover:bg-[var(--color-surface)]"
          >
            <Icon name="close" size={22} />
          </button>
        </div>
        <nav aria-labelledby={titleId} className="flex-1 overflow-y-auto overscroll-contain px-[var(--gutter)] pb-12 sm:px-12">
          <CategoryList onNavigate={onClose} />
        </nav>
      </div>
    </div>
  )
}

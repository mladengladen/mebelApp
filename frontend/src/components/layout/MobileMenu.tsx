import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { clsx } from 'clsx'
import { useTranslation } from 'react-i18next'
import { Icon } from '../ui/Icon'
import { useAuth } from '../../lib/auth/AuthContext'
import { useDialog } from '../../hooks/useDialog'
import { CategoryList } from './CategoryList'
import { Wordmark } from './Wordmark'
import { LanguageSwitch } from './LanguageSwitch'

const bigLink = 'flex min-h-14 items-center justify-between border-b border-[var(--color-border)] font-display text-[2rem] leading-none'
const smallLink = 'eyebrow inline-flex min-h-11 items-center text-[var(--color-text-soft)]'

/** Full-screen navigation panel for phones and tablets. */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation(['common', 'admin'])
  const { user, logout, bootstrapping } = useAuth()
  const panelRef = useRef<HTMLDivElement>(null)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  useDialog(panelRef, open, onClose)
  const isAdmin = user?.role === 'Admin'

  if (!open) return null

  return (
    <div
      ref={panelRef}
      id="mobile-nav"
      role="dialog"
      aria-modal="true"
      aria-label={t('common:menu')}
      tabIndex={-1}
      className="animate-fade-in fixed inset-0 z-[var(--z-drawer)] flex flex-col overflow-y-auto bg-[var(--color-bg)] text-[var(--color-text)] outline-none lg:hidden"
    >
      <div className="container-page flex h-[var(--header-h)] shrink-0 items-center justify-between border-b border-[var(--color-border)]">
        <span className="text-[1.5rem]">
          <Wordmark />
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common:closeMenu')}
          className="-mr-3 inline-flex size-11 items-center justify-center"
        >
          <Icon name="close" size={24} />
        </button>
      </div>

      <nav aria-label={t('common:mobileNav')} className="container-page flex flex-1 flex-col gap-10 py-8">
        <div className="flex flex-col">
          {/* Categories expand right here (no second panel); subcategories expand inside them. */}
          <button
            type="button"
            className={clsx(bigLink, 'text-left')}
            aria-expanded={categoriesOpen}
            aria-controls="mobile-categories"
            onClick={() => setCategoriesOpen((o) => !o)}
          >
            {t('common:categories')}
            <Icon
              name="chevronDown"
              size={22}
              className={clsx('transition-transform duration-[var(--duration-normal)] ease-[var(--ease-out)]', categoriesOpen && 'rotate-180')}
            />
          </button>
          <div
            id="mobile-categories"
            inert={!categoriesOpen}
            className={clsx(
              'grid transition-[grid-template-rows,opacity] duration-[var(--duration-normal)] ease-[var(--ease-out)]',
              categoriesOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
            )}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="border-b border-[var(--color-border)] py-3">
                <CategoryList onNavigate={onClose} />
              </div>
            </div>
          </div>
          {!bootstrapping && user && !isAdmin ? (
            <Link to="/orders" className={bigLink} onClick={onClose}>
              {t('common:myOrders')}
              <Icon name="arrowRight" size={22} />
            </Link>
          ) : null}
          {!bootstrapping && isAdmin ? (
            <Link to="/admin" className={bigLink} onClick={onClose}>
              {t('admin:adminHome')}
              <Icon name="arrowRight" size={22} />
            </Link>
          ) : null}
        </div>

        <div className="flex flex-col items-start gap-1">
          {!bootstrapping && user ? (
            <>
              <Link to="/profile" className={smallLink} onClick={onClose}>
                {t('common:profile')}
              </Link>
              <button
                type="button"
                className={smallLink}
                onClick={() => {
                  onClose()
                  void logout()
                }}
              >
                {t('common:logout')}
              </button>
            </>
          ) : (
            <Link to="/login" className={smallLink} onClick={onClose}>
              {t('common:login')}
            </Link>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[var(--color-border)] pt-4">
          <span className="eyebrow text-[var(--color-text-muted)]">{t('common:language')}</span>
          <LanguageSwitch />
        </div>
      </nav>
    </div>
  )
}

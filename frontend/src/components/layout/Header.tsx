import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from '../ui/Icon'
import { useAuth } from '../../lib/auth/AuthContext'
import { useScrolled } from '../../hooks/useScrolled'
import { Wordmark } from './Wordmark'
import { LanguageSwitch } from './LanguageSwitch'
import { MobileMenu } from './MobileMenu'
import { SiteSearch } from './SiteSearch'

const navLink =
  'eyebrow inline-flex min-h-11 items-center opacity-80 transition-opacity duration-[var(--duration-normal)] hover:opacity-100 aria-[current=page]:opacity-100'

export function Header({
  cartCount,
  onOpenCart,
  overlay = false,
}: {
  cartCount: number
  onOpenCart: () => void
  /** Transparent over a full-bleed hero until the page scrolls. */
  overlay?: boolean
}) {
  const { t } = useTranslation(['common', 'admin'])
  const { user, logout, bootstrapping } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const scrolled = useScrolled(24)
  const isAdmin = user?.role === 'Admin'
  const transparent = overlay && !scrolled && !menuOpen

  return (
    <header
      className={clsx(
        'sticky top-0 z-[var(--z-header)] h-[var(--header-h)] border-b transition-[background-color,color,border-color] duration-[var(--duration-slow)] ease-[var(--ease-luxe)]',
        transparent
          ? 'border-transparent bg-transparent text-[var(--color-inverse-text)]'
          : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)]',
      )}
    >
      <div className="container-page grid h-full grid-cols-[1fr_auto_1fr] items-center gap-2 lg:gap-6">
        <div className="flex items-center gap-1 lg:gap-8">
          <button
            type="button"
            className="-ml-3 inline-flex size-11 items-center justify-center lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={t('common:openMenu')}
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" size={24} />
          </button>
          <LanguageSwitch compact className="lg:hidden" />
          <nav className="hidden items-center gap-8 lg:flex" aria-label={t('common:mainNav')}>
            <NavLink to="/articles" className={navLink}>
              {t('common:articles')}
            </NavLink>
            {/* Admins manage orders under /admin/orders, so the customer "My orders" link is hidden for them. */}
            {!bootstrapping && user && !isAdmin ? (
              <NavLink to="/orders" className={navLink}>
                {t('common:myOrders')}
              </NavLink>
            ) : null}
            {!bootstrapping && isAdmin ? (
              <NavLink to="/admin" className={navLink}>
                {t('admin:adminHome')}
              </NavLink>
            ) : null}
          </nav>
        </div>

        <Link to="/" className="inline-flex min-h-11 items-center justify-center text-[1.25rem] sm:text-[1.5rem] lg:text-[1.75rem]">
          <Wordmark />
        </Link>

        <div className="flex items-center justify-end gap-6">
          <div className="hidden lg:block">
            <LanguageSwitch />
          </div>
          <div className="hidden items-center gap-6 lg:flex">
            {!bootstrapping && user ? (
              <>
                <NavLink to="/profile" className={navLink}>
                  {t('common:profile')}
                </NavLink>
                <button type="button" className={navLink} onClick={() => void logout()}>
                  {t('common:logout')}
                </button>
              </>
            ) : (
              <NavLink to="/login" className={navLink}>
                {t('common:login')}
              </NavLink>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label={t('common:search')}
            aria-expanded={searchOpen}
            aria-controls="header-search"
            className="relative inline-flex size-11 items-center justify-center"
          >
            <Icon name={searchOpen ? 'close' : 'search'} size={22} />
          </button>
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={cartCount > 0 ? t('common:cartWithCount', { count: cartCount }) : t('common:cart')}
            className="-mr-2 relative inline-flex size-11 items-center justify-center"
          >
            <Icon name="bag" size={24} />
            {cartCount > 0 ? (
              <span
                aria-hidden="true"
                className={clsx(
                  'absolute right-0.5 top-1 inline-flex min-w-[1.125rem] items-center justify-center rounded-[var(--radius-full)] px-1 text-[0.625rem] font-semibold leading-[1.125rem] tabular-nums',
                  transparent
                    ? 'bg-[var(--color-inverse-text)] text-[var(--color-inverse-bg)]'
                    : 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]',
                )}
              >
                {cartCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {searchOpen ? (
        <div
          id="header-search"
          className="absolute inset-x-0 top-full border-b border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] shadow-[var(--shadow-md)]"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setSearchOpen(false)
          }}
        >
          <div className="container-page py-3">
            <SiteSearch autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        </div>
      ) : null}

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  )
}

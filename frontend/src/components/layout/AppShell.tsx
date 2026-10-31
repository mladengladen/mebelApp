import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation, useMatch } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { AnnouncementBar } from './AnnouncementBar'
import { Header } from './Header'
import { Footer } from './Footer'
import { CartDrawer } from './CartDrawer'
import { CookieConsentBanner } from '../consent/CookieConsentBanner'
import { Spinner } from '../ui/Spinner'
import { useCart } from '../../lib/cart/CartContext'
import { OPEN_CART_EVENT } from '../../constants/events'

export function AppShell() {
  const { t } = useTranslation('common')
  const [cartOpen, setCartOpen] = useState(false)
  const { count } = useCart()
  // The home page is full-bleed and starts with a hero photo under a transparent header.
  const isHome = useMatch({ path: '/', end: true }) != null
  // Article pages open straight on the product: no announcement strip above the header.
  const isArticle = useMatch('/articles/:slug') != null
  const { pathname } = useLocation()

  // A new page starts at the top; query-only changes (filters, sort) keep the scroll position.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const open = () => setCartOpen(true)
    window.addEventListener(OPEN_CART_EVENT, open)
    return () => window.removeEventListener(OPEN_CART_EVENT, open)
  }, [])

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-[var(--z-modal)] bg-[var(--color-primary)] px-4 py-3 text-sm text-[var(--color-primary-contrast)] focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t('skipToContent')}
      </a>
      {isArticle ? null : <AnnouncementBar />}
      <Header cartCount={count} onOpenCart={() => setCartOpen(true)} overlay={isHome} />
      <main id="main" tabIndex={-1} className={clsx('flex-1 outline-none', !isHome && 'container-page pb-10 pt-6 lg:pb-16 lg:pt-8')}>
        <Suspense
          fallback={
            <div className="flex justify-center py-24">
              <Spinner />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <CookieConsentBanner />
    </div>
  )
}

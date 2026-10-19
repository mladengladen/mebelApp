import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'
import { CartDrawer } from './CartDrawer'
import { CookieConsentBanner } from '../consent/CookieConsentBanner'
import { useCart } from '../../lib/cart/CartContext'

export function AppShell() {
  const [cartOpen, setCartOpen] = useState(false)
  const { count } = useCart()

  return (
    <div className="flex min-h-screen flex-col">
      <Header cartCount={count} onOpenCart={() => setCartOpen(true)} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <CookieConsentBanner />
    </div>
  )
}

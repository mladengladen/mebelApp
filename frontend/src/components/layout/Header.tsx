import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'
import { useAuth } from '../../lib/auth/AuthContext'
import { openHangfireDashboard } from '../../features/admin/api/adminAnalyticsApi'

export function Header({ cartCount, onOpenCart }: { cartCount: number; onOpenCart: () => void }) {
  const { t, i18n } = useTranslation(['common', 'admin'])
  const { user, logout, bootstrapping, authFetch } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [jobsBusy, setJobsBusy] = useState(false)
  const isAdmin = user?.role === 'Admin'

  async function onOpenJobs() {
    if (jobsBusy) return
    setJobsBusy(true)
    try {
      await openHangfireDashboard(authFetch)
    } catch {
      /* home page surfaces Hangfire errors; header is best-effort */
    } finally {
      setJobsBusy(false)
      setMenuOpen(false)
    }
  }

  return (
    <header className="sticky top-0 z-[var(--z-header)] border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-bg-elevated)_92%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            type="button"
            className="md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {t('menu')}
          </Button>
          <Link to="/" className="text-lg font-bold tracking-tight text-[var(--color-text)]">
            Mebel
          </Link>
        </div>

        <nav className="hidden items-center gap-4 md:flex" aria-label="Main">
          <Link to="/articles" className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]">
            {t('articles')}
          </Link>
          <Link to="/orders" className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]">
            {t('myOrders')}
          </Link>
          {!bootstrapping && user ? (
            <>
              {isAdmin ? (
                <>
                  <Link to="/admin" className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]">
                    {t('admin:adminHome')}
                  </Link>
                  <Link
                    to="/admin/analysis"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {t('admin:analysisNav')}
                  </Link>
                  <Link
                    to="/admin/orders"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {t('admin:ordersNav')}
                  </Link>
                  <Link
                    to="/admin/returns"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {t('admin:returnsNav')}
                  </Link>
                  <Link
                    to="/admin/users"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {t('admin:usersNav')}
                  </Link>
                  <Link
                    to="/admin/articles"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {t('admin:articlesNav')}
                  </Link>
                  <Link
                    to="/admin/promotions"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {t('admin:promotionsNav')}
                  </Link>
                  <button
                    type="button"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)] disabled:opacity-60"
                    disabled={jobsBusy}
                    onClick={() => void onOpenJobs()}
                  >
                    {t('admin:jobsNav')}
                  </button>
                  <Link
                    to="/admin/settlements"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {t('admin:settlementsNav')}
                  </Link>
                  <Link
                    to="/admin/settings"
                    className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                  >
                    {t('admin:settings')}
                  </Link>
                </>
              ) : null}
              <Link to="/profile" className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]">
                {t('profile')}
              </Link>
              <button
                type="button"
                className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]"
                onClick={() => void logout()}
              >
                {t('logout')}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]">
                {t('login')}
              </Link>
              <Link to="/register" className="text-sm font-medium text-[var(--color-text)] hover:text-[var(--color-accent)]">
                {t('register')}
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="lang">
            {t('language')}
          </label>
          <select
            id="lang"
            className="min-h-11 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 text-sm"
            value={i18n.language.startsWith('mk') ? 'mk' : 'en'}
            onChange={(e) => void i18n.changeLanguage(e.target.value)}
          >
            <option value="en">EN</option>
            <option value="mk">MK</option>
          </select>
          <Button type="button" variant="secondary" onClick={onOpenCart} aria-label={t('cart')}>
            {t('cart')}
            {cartCount > 0 ? <Badge>{cartCount}</Badge> : null}
          </Button>
        </div>
      </div>

      {menuOpen ? (
        <nav id="mobile-nav" className="animate-fade-up flex flex-col gap-2 border-t border-[var(--color-border)] px-4 py-3 md:hidden" aria-label="Mobile">
          <Link to="/articles" onClick={() => setMenuOpen(false)}>
            {t('articles')}
          </Link>
          <Link to="/orders" onClick={() => setMenuOpen(false)}>
            {t('myOrders')}
          </Link>
          {!bootstrapping && user ? (
            <>
              {isAdmin ? (
                <>
                  <Link to="/admin" onClick={() => setMenuOpen(false)}>
                    {t('admin:adminHome')}
                  </Link>
                  <Link to="/admin/analysis" onClick={() => setMenuOpen(false)}>
                    {t('admin:analysisNav')}
                  </Link>
                  <Link to="/admin/orders" onClick={() => setMenuOpen(false)}>
                    {t('admin:ordersNav')}
                  </Link>
                  <Link to="/admin/returns" onClick={() => setMenuOpen(false)}>
                    {t('admin:returnsNav')}
                  </Link>
                  <Link to="/admin/users" onClick={() => setMenuOpen(false)}>
                    {t('admin:usersNav')}
                  </Link>
                  <Link to="/admin/articles" onClick={() => setMenuOpen(false)}>
                    {t('admin:articlesNav')}
                  </Link>
                  <Link to="/admin/promotions" onClick={() => setMenuOpen(false)}>
                    {t('admin:promotionsNav')}
                  </Link>
                  <Link to="/admin/colors" onClick={() => setMenuOpen(false)}>
                    {t('admin:colorsNav')}
                  </Link>
                  <Link to="/admin/categories" onClick={() => setMenuOpen(false)}>
                    {t('admin:categoriesNav')}
                  </Link>
                  <button type="button" disabled={jobsBusy} onClick={() => void onOpenJobs()}>
                    {t('admin:jobsNav')}
                  </button>
                  <Link to="/admin/settlements" onClick={() => setMenuOpen(false)}>
                    {t('admin:settlementsNav')}
                  </Link>
                  <Link to="/admin/settings" onClick={() => setMenuOpen(false)}>
                    {t('admin:settings')}
                  </Link>
                </>
              ) : null}
              <Link to="/profile" onClick={() => setMenuOpen(false)}>
                {t('profile')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  void logout()
                }}
              >
                {t('logout')}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)}>
                {t('login')}
              </Link>
              <Link to="/register" onClick={() => setMenuOpen(false)}>
                {t('register')}
              </Link>
            </>
          )}
        </nav>
      ) : null}
    </header>
  )
}

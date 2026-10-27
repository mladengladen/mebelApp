import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { useAuth } from '../../lib/auth/AuthContext'

const CONSENT_COOKIE = 'cookie_consent'
const VERSION = import.meta.env.VITE_CONSENT_VERSION ?? '1'
const DAYS = Number(import.meta.env.VITE_CONSENT_DAYS ?? 365)

type Consent = {
  version: string
  ts: number
  preferences: boolean
  analytics: boolean
}

function readConsent(): Consent | null {
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${CONSENT_COOKIE}=`))
  if (!match) return null
  try {
    return JSON.parse(decodeURIComponent(match.split('=').slice(1).join('='))) as Consent
  } catch {
    return null
  }
}

function writeConsent(value: Consent) {
  const maxAge = DAYS * 24 * 60 * 60
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(value))}; path=/; max-age=${maxAge}; samesite=lax`
}

export function CookieConsentBanner() {
  const { t } = useTranslation('common')
  const { user, bootstrapping } = useAuth()
  const [visible, setVisible] = useState(false)
  const [manage, setManage] = useState(false)
  const [preferences, setPreferences] = useState(false)
  const [analytics, setAnalytics] = useState(false)

  useEffect(() => {
    if (bootstrapping || user) {
      setVisible(false)
      return
    }
    const existing = readConsent()
    if (!existing || existing.version !== VERSION) {
      setVisible(true)
    }
  }, [bootstrapping, user])

  useEffect(() => {
    const open = () => {
      const existing = readConsent()
      setPreferences(existing?.preferences ?? false)
      setAnalytics(existing?.analytics ?? false)
      setManage(true)
      setVisible(true)
    }
    window.addEventListener('mebel:open-cookie-settings', open)
    return () => window.removeEventListener('mebel:open-cookie-settings', open)
  }, [])

  function save(next: Omit<Consent, 'version' | 'ts'>) {
    writeConsent({ version: VERSION, ts: Date.now(), ...next })
    setVisible(false)
    setManage(false)
  }

  if (!visible) return null

  return (
    <>
      <div
        role="region"
        aria-label={t('cookiePreferences')}
        className="animate-fade-up fixed inset-x-0 bottom-0 z-[var(--z-modal)] border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-4 shadow-[var(--shadow-md)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-md sm:rounded-[var(--radius-lg)] sm:border sm:p-6"
      >
        <p className="text-sm leading-relaxed text-[var(--color-text-soft)]">
          {t('cookieBanner')}{' '}
          <Link to="/legal/cookies" className="underline underline-offset-4">
            {t('cookies')}
          </Link>{' '}
          ·{' '}
          <Link to="/legal/privacy" className="underline underline-offset-4">
            {t('privacy')}
          </Link>
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => save({ preferences: true, analytics: true })}>
            {t('acceptAll')}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => save({ preferences: false, analytics: false })}>
            {t('rejectNonEssential')}
          </Button>
          <Button type="button" variant="link" className="ml-2 min-h-11 text-xs" onClick={() => setManage(true)}>
            {t('managePreferences')}
          </Button>
        </div>
      </div>

      <Modal open={manage} title={t('cookiePreferences')} onClose={() => setManage(false)}>
        <div className="text-sm">
          <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
          <label className="flex min-h-14 items-center justify-between gap-4">
            <span>{t('consentNecessary')}</span>
            <input type="checkbox" checked disabled className="size-5 accent-[var(--color-primary)]" />
          </label>
          <label className="flex min-h-14 items-center justify-between gap-4">
            <span>{t('consentPreferences')}</span>
            <input
              type="checkbox"
              className="size-5 accent-[var(--color-primary)]"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
            />
          </label>
          <label className="flex min-h-14 items-center justify-between gap-4">
            <span>{t('consentAnalytics')}</span>
            <input
              type="checkbox"
              className="size-5 accent-[var(--color-primary)]"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
            />
          </label>
          </div>
          <Button type="button" size="lg" className="mt-6 w-full" onClick={() => save({ preferences, analytics })}>
            {t('savePreferences')}
          </Button>
        </div>
      </Modal>
    </>
  )
}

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
      <div className="fixed inset-x-0 bottom-0 z-[var(--z-modal)] border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 shadow-[var(--shadow-md)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm">
            {t('cookieBanner')}{' '}
            <Link to="/legal/cookies" className="underline">
              {t('cookies')}
            </Link>{' '}
            ·{' '}
            <Link to="/legal/privacy" className="underline">
              {t('privacy')}
            </Link>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => save({ preferences: true, analytics: true })}>
              {t('acceptAll')}
            </Button>
            <Button type="button" variant="secondary" onClick={() => save({ preferences: false, analytics: false })}>
              {t('rejectNonEssential')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setManage(true)}>
              {t('managePreferences')}
            </Button>
          </div>
        </div>
      </div>

      <Modal open={manage} title={t('cookiePreferences')} onClose={() => setManage(false)}>
        <div className="space-y-4 text-sm">
          <label className="flex items-center justify-between gap-4">
            <span>{t('consentNecessary')}</span>
            <input type="checkbox" checked disabled className="min-h-5 min-w-5" />
          </label>
          <label className="flex items-center justify-between gap-4">
            <span>{t('consentPreferences')}</span>
            <input
              type="checkbox"
              className="min-h-5 min-w-5"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
            />
          </label>
          <label className="flex items-center justify-between gap-4">
            <span>{t('consentAnalytics')}</span>
            <input
              type="checkbox"
              className="min-h-5 min-w-5"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
            />
          </label>
          <Button type="button" className="w-full" onClick={() => save({ preferences, analytics })}>
            {t('savePreferences')}
          </Button>
        </div>
      </Modal>
    </>
  )
}

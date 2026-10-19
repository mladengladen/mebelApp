import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { PhoneInput } from '../../../../components/ui/PhoneInput'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { Spinner } from '../../../../components/ui/Spinner'
import { DEFAULT_DIAL_CODE, isLikelyE164, splitPhone } from '../../../../lib/phone/countryDialCodes'

type Address = {
  id: number
  label?: string | null
  firstName: string
  lastName: string
  phone: string
  settlementId: number
  settlementName?: string | null
  street?: string | null
  streetNumber?: string | null
  isDefault: boolean
}

type Settlement = { id: number; name: string; municipality?: string | null }

type Toast = { kind: 'success' | 'error'; text: string }

export function ProfilePage() {
  const { t } = useTranslation('auth')
  const { authFetch, user, logout } = useAuth()
  const [firstName, setFirstName] = useState(user?.firstName ?? '')
  const [lastName, setLastName] = useState(user?.lastName ?? '')
  const [phoneDial, setPhoneDial] = useState(DEFAULT_DIAL_CODE)
  const [phoneNational, setPhoneNational] = useState('')
  const [language, setLanguage] = useState(user?.preferredLanguage ?? 'en')
  const [addresses, setAddresses] = useState<Address[]>([])
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<Toast | null>(null)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileJustSaved, setProfileJustSaved] = useState(false)
  const [addrSaving, setAddrSaving] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const toastTimer = useRef<number | null>(null)
  const savedTimer = useRef<number | null>(null)
  const [addrForm, setAddrForm] = useState({
    settlementId: 0,
    street: '',
    streetNumber: '',
    isDefault: false,
  })

  function showToast(kind: Toast['kind'], text: string) {
    setToast({ kind, text })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (savedTimer.current) window.clearTimeout(savedTimer.current)
    }
  }, [])

  useEffect(() => {
    void (async () => {
      const [profileRes, addrRes, settRes] = await Promise.all([
        authFetch('/api/profile'),
        authFetch('/api/addresses'),
        authFetch('/api/settlements'),
      ])
      if (profileRes.ok) {
        const p = await profileRes.json()
        setFirstName(p.firstName)
        setLastName(p.lastName)
        const split = splitPhone(p.phone ?? '')
        setPhoneDial(split.dial)
        setPhoneNational(split.national)
        setLanguage(p.preferredLanguage)
      }
      if (addrRes.ok) setAddresses(await addrRes.json())
      if (settRes.ok) {
        const list = (await settRes.json()) as Settlement[]
        setSettlements(list)
        if (list[0]) setAddrForm((f) => ({ ...f, settlementId: list[0].id }))
      }
      setLoading(false)
    })()
  }, [authFetch])

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    if (phoneNational.trim() && !isLikelyE164(phoneDial, phoneNational)) {
      showToast('error', t('errors.InvalidPhone'))
      return
    }
    setProfileSaving(true)
    setProfileJustSaved(false)
    const res = await authFetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName,
        lastName,
        phone: phoneNational.trim() ? phoneNational : null,
        phoneCountryPrefix: phoneDial,
        preferredLanguage: language,
      }),
    })
    setProfileSaving(false)
    if (res.ok) {
      setProfileJustSaved(true)
      showToast('success', t('profileSaved'))
      if (savedTimer.current) window.clearTimeout(savedTimer.current)
      savedTimer.current = window.setTimeout(() => setProfileJustSaved(false), 2000)
    } else {
      const err = await res.json().catch(() => ({}))
      showToast(
        'error',
        err.code === 'InvalidPhone' ? t('errors.InvalidPhone') : t('errors.generic'),
      )
    }
  }

  async function addAddress(e: FormEvent) {
    e.preventDefault()
    setAddrSaving(true)
    // Contact fields are filled server-side from the profile.
    const res = await authFetch('/api/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settlementId: addrForm.settlementId,
        street: addrForm.street || null,
        streetNumber: addrForm.streetNumber || null,
        isDefault: addrForm.isDefault,
      }),
    })
    setAddrSaving(false)
    if (res.ok) {
      const created = await res.json()
      setAddresses((prev) => (created.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev).concat(created))
      setAddrForm((f) => ({ ...f, street: '', streetNumber: '', isDefault: false }))
      showToast('success', t('addressSaved'))
    } else {
      const err = await res.json().catch(() => ({}))
      showToast(
        'error',
        err.code === 'AddressContactIncomplete' ? t('errors.AddressContactIncomplete') : t('errors.generic'),
      )
    }
  }

  async function removeAddress(id: number) {
    const res = await authFetch(`/api/addresses/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id))
      showToast('success', t('addressDeleted'))
    } else {
      showToast('error', t('errors.generic'))
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      showToast('error', t('errors.PasswordMismatch'))
      return
    }
    setPasswordSaving(true)
    const res = await authFetch('/api/profile/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    setPasswordSaving(false)
    if (res.ok) {
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      showToast('success', t('passwordChanged'))
    } else {
      const err = await res.json().catch(() => ({}))
      showToast(
        'error',
        err.code ? t(`errors.${err.code}`, { defaultValue: t('errors.generic') }) : t('errors.generic'),
      )
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="animate-fade-up mx-auto max-w-2xl space-y-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t('profileTitle')}</h1>
        <Button type="button" variant="secondary" onClick={() => void logout()}>
          {t('logout')}
        </Button>
      </div>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={
            toast.kind === 'success'
              ? 'rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-4 py-3 text-sm text-[var(--color-text)]'
              : 'rounded-[var(--radius-md)] border border-[var(--color-danger)] bg-[color-mix(in_srgb,var(--color-danger)_10%,var(--color-bg))] px-4 py-3 text-sm text-[var(--color-danger)]'
          }
        >
          {toast.text}
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={saveProfile}>
        <h2 className="text-lg font-medium">{t('personalInfo')}</h2>
        <label className="block space-y-1 text-sm">
          <span>{t('firstName')}</span>
          <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('lastName')}</span>
          <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required />
        </label>
        <div className="space-y-1 text-sm">
          <span>{t('phone')}</span>
          <PhoneInput
            dial={phoneDial}
            national={phoneNational}
            onDialChange={setPhoneDial}
            onNationalChange={setPhoneNational}
          />
        </div>
        <label className="block space-y-1 text-sm">
          <span>{t('language')}</span>
          <select
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="en">EN</option>
            <option value="mk">MK</option>
          </select>
        </label>
        <Button type="submit" disabled={profileSaving}>
          {profileSaving ? t('saving') : profileJustSaved ? t('saved') : t('saveProfile')}
        </Button>
      </form>

      <form className="space-y-4 border-t border-[var(--color-border)] pt-8" onSubmit={changePassword}>
        <h2 className="text-lg font-medium">{t('changePassword')}</h2>
        <label className="block space-y-1 text-sm">
          <span>{t('currentPassword')}</span>
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('newPassword')}</span>
          <Input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t('confirmPassword')}</span>
          <Input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </label>
        <Button type="submit" disabled={passwordSaving}>
          {passwordSaving ? t('saving') : t('changePasswordSubmit')}
        </Button>
      </form>

      <section className="space-y-4 border-t border-[var(--color-border)] pt-8">
        <h2 className="text-lg font-medium">{t('addresses')}</h2>
        <ul className="space-y-3">
          {addresses.map((a) => (
            <li key={a.id} className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4">
              <p className="font-medium">
                {a.settlementName}
                {a.isDefault ? ` (${t('defaultAddress')})` : ''}
              </p>
              <p className="text-sm text-[var(--color-text-muted)]">
                {[a.street, a.streetNumber].filter(Boolean).join(' ')}
              </p>
              <Button type="button" variant="ghost" className="mt-2" onClick={() => void removeAddress(a.id)}>
                {t('deleteAddress')}
              </Button>
            </li>
          ))}
        </ul>

        <form className="space-y-3 border-t border-[var(--color-border)] pt-4" onSubmit={addAddress}>
          <h3 className="font-medium">{t('addAddress')}</h3>
          <p className="text-sm text-[var(--color-text-muted)]">{t('addressUsesProfileContact')}</p>
          <label className="block space-y-1 text-sm">
            <span>{t('settlement')}</span>
            <select
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3"
              value={addrForm.settlementId}
              onChange={(e) => setAddrForm({ ...addrForm, settlementId: Number(e.target.value) })}
              required
            >
              {settlements.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('street')}</span>
            <Input value={addrForm.street} onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })} />
          </label>
          <label className="block space-y-1 text-sm">
            <span>{t('streetNumber')}</span>
            <Input
              value={addrForm.streetNumber}
              onChange={(e) => setAddrForm({ ...addrForm, streetNumber: e.target.value })}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={addrForm.isDefault}
              onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
            />
            {t('defaultAddress')}
          </label>
          <Button type="submit" disabled={addrSaving}>
            {addrSaving ? t('saving') : t('saveAddress')}
          </Button>
        </form>
      </section>
    </div>
  )
}

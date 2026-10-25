import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { Button } from '../../../../components/ui/Button'
import { Icon } from '../../../../components/ui/Icon'
import { Toast } from '../../../../components/ui/Toast'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { Spinner } from '../../../../components/ui/Spinner'
import { DEFAULT_DIAL_CODE, isLikelyE164, splitPhone } from '../../../../lib/phone/countryDialCodes'
import { ProfileSection } from '../components/ProfileSection'
import { PersonalInfoForm } from '../components/PersonalInfoForm'
import { PasswordForm } from '../components/PasswordForm'
import { AddressBook } from '../components/AddressBook'

const SECTIONS = [
  { id: 'personal', key: 'personalInfo' },
  { id: 'addresses', key: 'addresses' },
  { id: 'password', key: 'changePassword' },
] as const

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
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="space-y-12">
      <Seo title={`${t('profileTitle')} — Mebel`} />
      <header className="space-y-4">
        <p className="eyebrow text-[var(--color-text-muted)]">{t('accountEyebrow')}</p>
        <h1 className="display-heading text-[length:var(--text-4xl)]">
          {firstName ? t('greeting', { name: firstName }) : t('profileTitle')}
        </h1>
      </header>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-20">
        <nav aria-label={t('profileTitle')} className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
          <ul className="-mx-[var(--gutter)] flex gap-1 overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:flex-col lg:px-0">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="flex min-h-11 items-center whitespace-nowrap rounded-[var(--radius-md)] px-3 text-sm text-[var(--color-text-soft)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
                >
                  {t(section.key)}
                </a>
              </li>
            ))}
            <li>
              <Link
                to="/orders"
                className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] px-3 text-sm text-[var(--color-text-soft)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
              >
                {t('myOrdersLink')}
                <Icon name="arrowRight" size={14} />
              </Link>
            </li>
          </ul>
          <Button type="button" variant="link" className="mt-6 hidden text-xs lg:inline-flex" onClick={() => void logout()}>
            {t('logout')}
          </Button>
        </nav>

        <div className="min-w-0 space-y-16">
          <ProfileSection id="personal" title={t('personalInfo')} lead={t('personalInfoLead')}>
            <PersonalInfoForm
              email={user?.email ?? ''}
              firstName={firstName}
              setFirstName={setFirstName}
              lastName={lastName}
              setLastName={setLastName}
              phoneDial={phoneDial}
              setPhoneDial={setPhoneDial}
              phoneNational={phoneNational}
              setPhoneNational={setPhoneNational}
              language={language}
              setLanguage={setLanguage}
              saving={profileSaving}
              justSaved={profileJustSaved}
              onSubmit={saveProfile}
            />
          </ProfileSection>

          <ProfileSection id="addresses" title={t('addresses')} lead={t('addressesLead')}>
            <AddressBook
              addresses={addresses}
              settlements={settlements}
              form={addrForm}
              setForm={setAddrForm}
              saving={addrSaving}
              onAdd={addAddress}
              onRemove={(id) => void removeAddress(id)}
            />
          </ProfileSection>

          <ProfileSection id="password" title={t('changePassword')} lead={t('changePasswordLead')}>
            <PasswordForm
              currentPassword={currentPassword}
              setCurrentPassword={setCurrentPassword}
              newPassword={newPassword}
              setNewPassword={setNewPassword}
              confirmPassword={confirmPassword}
              setConfirmPassword={setConfirmPassword}
              saving={passwordSaving}
              onSubmit={changePassword}
            />
          </ProfileSection>

          <div className="border-t border-[var(--color-border)] pt-10 lg:hidden">
            <Button type="button" variant="secondary" onClick={() => void logout()}>
              {t('logout')}
            </Button>
          </div>
        </div>
      </div>

      <Toast toast={toast} />
    </div>
  )
}

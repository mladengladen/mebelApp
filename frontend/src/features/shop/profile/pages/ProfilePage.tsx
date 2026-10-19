import { type FormEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { useAuth } from '../../../../lib/auth/AuthContext'
import { Spinner } from '../../../../components/ui/Spinner'

type Address = {
  id: number
  label?: string | null
  firstName: string
  lastName: string
  phone: string
  settlementId: number
  settlementName?: string | null
  street?: string | null
  isDefault: boolean
}

type Settlement = { id: number; name: string; municipality?: string | null }

export function ProfilePage() {
  const { t } = useTranslation('auth')
  const { authFetch, user, logout } = useAuth()
  const [firstName, setFirstName] = useState(user?.firstName ?? '')
  const [lastName, setLastName] = useState(user?.lastName ?? '')
  const [phone, setPhone] = useState('')
  const [language, setLanguage] = useState(user?.preferredLanguage ?? 'en')
  const [addresses, setAddresses] = useState<Address[]>([])
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<string | null>(null)
  const [addrForm, setAddrForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    settlementId: 0,
    street: '',
    isDefault: false,
  })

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
        setPhone(p.phone ?? '')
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
    const res = await authFetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firstName, lastName, phone: phone || null, preferredLanguage: language }),
    })
    setMessage(res.ok ? t('profileSaved') : t('errors.generic'))
  }

  async function addAddress(e: FormEvent) {
    e.preventDefault()
    const res = await authFetch('/api/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(addrForm),
    })
    if (res.ok) {
      const created = await res.json()
      setAddresses((prev) => [...prev, created])
      setMessage(t('addressSaved'))
    } else {
      setMessage(t('errors.generic'))
    }
  }

  async function removeAddress(id: number) {
    const res = await authFetch(`/api/addresses/${id}`, { method: 'DELETE' })
    if (res.ok) setAddresses((prev) => prev.filter((a) => a.id !== id))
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
      {message ? <p className="text-sm text-[var(--color-text-muted)]">{message}</p> : null}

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
        <label className="block space-y-1 text-sm">
          <span>{t('phone')}</span>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" />
        </label>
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
        <Button type="submit">{t('saveProfile')}</Button>
      </form>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">{t('addresses')}</h2>
        <ul className="space-y-3">
          {addresses.map((a) => (
            <li key={a.id} className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4">
              <p className="font-medium">
                {a.firstName} {a.lastName} {a.isDefault ? `(${t('defaultAddress')})` : ''}
              </p>
              <p className="text-sm text-[var(--color-text-muted)]">
                {a.settlementName} {a.street} · {a.phone}
              </p>
              <Button type="button" variant="ghost" className="mt-2" onClick={() => void removeAddress(a.id)}>
                {t('deleteAddress')}
              </Button>
            </li>
          ))}
        </ul>

        <form className="space-y-3 border-t border-[var(--color-border)] pt-4" onSubmit={addAddress}>
          <h3 className="font-medium">{t('addAddress')}</h3>
          <Input placeholder={t('firstName')} required value={addrForm.firstName} onChange={(e) => setAddrForm({ ...addrForm, firstName: e.target.value })} />
          <Input placeholder={t('lastName')} required value={addrForm.lastName} onChange={(e) => setAddrForm({ ...addrForm, lastName: e.target.value })} />
          <Input placeholder={t('phone')} required value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} />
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
          <Input placeholder={t('street')} value={addrForm.street} onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} />
            {t('defaultAddress')}
          </label>
          <Button type="submit">{t('saveAddress')}</Button>
        </form>
      </section>
    </div>
  )
}

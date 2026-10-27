import { useTranslation } from 'react-i18next'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { PhoneInput } from '../../../../components/ui/PhoneInput'

type Setter = (value: string) => void

/** Email (guests type it, accounts see theirs read-only), phone, and name. */
export function ContactFields({
  accountEmail,
  email,
  setEmail,
  phoneDial,
  setPhoneDial,
  phoneNational,
  setPhoneNational,
  firstName,
  setFirstName,
  lastName,
  setLastName,
}: {
  /** Set for logged-in users; the order uses the account email. */
  accountEmail: string | null
  email: string
  setEmail: Setter
  phoneDial: string
  setPhoneDial: Setter
  phoneNational: string
  setPhoneNational: Setter
  firstName: string
  setFirstName: Setter
  lastName: string
  setLastName: Setter
}) {
  const { t } = useTranslation(['checkout', 'auth'])

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {accountEmail != null ? (
        <FormField label={t('auth:email')} hint={t('checkout:accountEmailHint')} className="sm:col-span-2">
          {(field) => <Input {...field} type="email" value={email || accountEmail} readOnly disabled autoComplete="email" />}
        </FormField>
      ) : (
        <FormField label={t('auth:email')} required hint={t('checkout:guestEmailHint')} className="sm:col-span-2">
          {(field) => (
            <Input {...field} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          )}
        </FormField>
      )}
      <FormField label={t('auth:phone')} required className="sm:col-span-2">
        {(field) => (
          <PhoneInput
            id={field.id}
            aria-describedby={field['aria-describedby']}
            dial={phoneDial}
            national={phoneNational}
            onDialChange={setPhoneDial}
            onNationalChange={setPhoneNational}
            required
          />
        )}
      </FormField>
      <FormField label={t('auth:firstName')} required>
        {(field) => <Input {...field} required value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" />}
      </FormField>
      <FormField label={t('auth:lastName')} required>
        {(field) => <Input {...field} required value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" />}
      </FormField>
    </div>
  )
}

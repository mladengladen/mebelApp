import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { PhoneInput } from '../../../../components/ui/PhoneInput'
import { Select } from '../../../../components/ui/Select'

type Setter = (value: string) => void

export function PersonalInfoForm({
  email,
  firstName,
  setFirstName,
  lastName,
  setLastName,
  phoneDial,
  setPhoneDial,
  phoneNational,
  setPhoneNational,
  language,
  setLanguage,
  saving,
  justSaved,
  onSubmit,
}: {
  email: string
  firstName: string
  setFirstName: Setter
  lastName: string
  setLastName: Setter
  phoneDial: string
  setPhoneDial: Setter
  phoneNational: string
  setPhoneNational: Setter
  language: string
  setLanguage: Setter
  saving: boolean
  justSaved: boolean
  onSubmit: (e: FormEvent) => void
}) {
  const { t } = useTranslation('auth')

  return (
    <form className="grid max-w-2xl gap-5 sm:grid-cols-2" onSubmit={onSubmit}>
      <FormField label={t('email')} hint={t('emailReadOnlyHint')} className="sm:col-span-2">
        {(field) => <Input {...field} type="email" value={email} readOnly disabled />}
      </FormField>
      <FormField label={t('firstName')} required>
        {(field) => <Input {...field} value={firstName} onChange={(e) => setFirstName(e.target.value)} required autoComplete="given-name" />}
      </FormField>
      <FormField label={t('lastName')} required>
        {(field) => <Input {...field} value={lastName} onChange={(e) => setLastName(e.target.value)} required autoComplete="family-name" />}
      </FormField>
      <FormField label={t('phone')} hint={t('phoneProfileHint')} className="sm:col-span-2">
        {(field) => (
          <PhoneInput
            id={field.id}
            aria-describedby={field['aria-describedby']}
            dial={phoneDial}
            national={phoneNational}
            onDialChange={setPhoneDial}
            onNationalChange={setPhoneNational}
          />
        )}
      </FormField>
      <FormField label={t('language')} hint={t('languageHint')} className="sm:col-span-2">
        {(field) => (
          <Select {...field} className="w-full sm:w-64" value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="en">English</option>
            <option value="mk">Македонски</option>
          </Select>
        )}
      </FormField>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={saving}>
          {saving ? t('saving') : justSaved ? t('saved') : t('saveProfile')}
        </Button>
      </div>
    </form>
  )
}

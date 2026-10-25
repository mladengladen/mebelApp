import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { FormField } from '../../../../components/ui/FormField'
import { PasswordInput } from '../../../../components/ui/PasswordInput'

type Setter = (value: string) => void

export function PasswordForm({
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  saving,
  onSubmit,
}: {
  currentPassword: string
  setCurrentPassword: Setter
  newPassword: string
  setNewPassword: Setter
  confirmPassword: string
  setConfirmPassword: Setter
  saving: boolean
  onSubmit: (e: FormEvent) => void
}) {
  const { t } = useTranslation('auth')

  return (
    <form className="grid max-w-2xl gap-5 sm:grid-cols-2" onSubmit={onSubmit}>
      <FormField label={t('currentPassword')} required className="sm:col-span-2 sm:max-w-sm">
        {(field) => (
          <PasswordInput
            {...field}
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        )}
      </FormField>
      <FormField label={t('newPassword')} required hint={t('passwordHint')}>
        {(field) => (
          <PasswordInput
            {...field}
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        )}
      </FormField>
      <FormField label={t('confirmPassword')} required>
        {(field) => (
          <PasswordInput
            {...field}
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        )}
      </FormField>
      <div className="sm:col-span-2">
        <Button type="submit" variant="secondary" disabled={saving}>
          {saving ? t('saving') : t('changePasswordSubmit')}
        </Button>
      </div>
    </form>
  )
}

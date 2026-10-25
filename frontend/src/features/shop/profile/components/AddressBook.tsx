import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '../../../../components/ui/Badge'
import { Button } from '../../../../components/ui/Button'
import { Checkbox } from '../../../../components/ui/Checkbox'
import { FormField } from '../../../../components/ui/FormField'
import { Icon } from '../../../../components/ui/Icon'
import { Input } from '../../../../components/ui/Input'
import { Select } from '../../../../components/ui/Select'

type Address = {
  id: number
  settlementName?: string | null
  street?: string | null
  streetNumber?: string | null
  isDefault: boolean
}

export type AddressFormState = { settlementId: number; street: string; streetNumber: string; isDefault: boolean }

/** Saved addresses as cards plus the "add address" form. Name and phone come from the profile. */
export function AddressBook({
  addresses,
  settlements,
  form,
  setForm,
  saving,
  onAdd,
  onRemove,
}: {
  addresses: Address[]
  settlements: { id: number; name: string }[]
  form: AddressFormState
  setForm: (next: AddressFormState) => void
  saving: boolean
  onAdd: (e: FormEvent) => void
  onRemove: (id: number) => void
}) {
  const { t } = useTranslation('auth')

  return (
    <div className="space-y-10">
      {addresses.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="flex flex-col justify-between gap-6 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-6">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-xl font-medium leading-snug">{a.settlementName}</p>
                  {a.isDefault ? <Badge tone="ink">{t('defaultAddress')}</Badge> : null}
                </div>
                <p className="text-sm text-[var(--color-text-soft)]">{[a.street, a.streetNumber].filter(Boolean).join(' ') || '—'}</p>
              </div>
              <button
                type="button"
                onClick={() => onRemove(a.id)}
                className="inline-flex min-h-11 items-center gap-2 self-start text-xs text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-danger)] hover:underline"
              >
                <Icon name="close" size={14} />
                {t('deleteAddress')}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)]">{t('noAddresses')}</p>
      )}

      <form className="max-w-2xl space-y-5 rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-6 sm:p-8" onSubmit={onAdd}>
        <div className="space-y-1">
          <h3 className="font-display text-xl font-medium">{t('addAddress')}</h3>
          <p className="text-sm text-[var(--color-text-soft)]">{t('addressUsesProfileContact')}</p>
        </div>
        <FormField label={t('settlement')} required>
          {(field) => (
            <Select
              {...field}
              className="w-full"
              value={form.settlementId}
              onChange={(e) => setForm({ ...form, settlementId: Number(e.target.value) })}
              required
            >
              {settlements.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        <div className="grid gap-5 sm:grid-cols-[1fr_10rem]">
          <FormField label={t('street')}>
            {(field) => (
              <Input {...field} value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} autoComplete="address-line1" />
            )}
          </FormField>
          <FormField label={t('streetNumber')}>
            {(field) => <Input {...field} value={form.streetNumber} onChange={(e) => setForm({ ...form, streetNumber: e.target.value })} />}
          </FormField>
        </div>
        <Checkbox label={t('makeDefault')} checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
        <Button type="submit" disabled={saving}>
          {saving ? t('saving') : t('saveAddress')}
        </Button>
      </form>
    </div>
  )
}

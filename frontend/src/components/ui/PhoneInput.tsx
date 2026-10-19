import { useTranslation } from 'react-i18next'
import { COUNTRY_DIAL_CODES } from '../../lib/phone/countryDialCodes'
import { Input } from './Input'

type Props = {
  dial: string
  national: string
  onDialChange: (dial: string) => void
  onNationalChange: (national: string) => void
  required?: boolean
  id?: string
}

export function PhoneInput({ dial, national, onDialChange, onNationalChange, required, id }: Props) {
  const { t } = useTranslation(['common', 'auth'])

  return (
    <div className="flex gap-2">
      <select
        aria-label={t('common:phoneCountryCode', { defaultValue: 'Country code' })}
        className="min-h-11 max-w-[11rem] shrink-0 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] px-2 text-sm"
        value={dial}
        onChange={(e) => onDialChange(e.target.value)}
      >
        {COUNTRY_DIAL_CODES.map((c) => (
          <option key={c.iso} value={c.dial}>
            {t(`common:dialCodes.${c.iso}`, { defaultValue: `${c.iso} ${c.dial}` })}
          </option>
        ))}
      </select>
      <Input
        id={id}
        required={required}
        value={national}
        onChange={(e) => onNationalChange(e.target.value)}
        inputMode="tel"
        autoComplete="tel-national"
        className="flex-1"
        aria-label={t('auth:phone')}
      />
    </div>
  )
}

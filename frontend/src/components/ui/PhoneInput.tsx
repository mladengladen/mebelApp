import { useTranslation } from 'react-i18next'
import { COUNTRY_DIAL_CODES } from '../../lib/phone/countryDialCodes'
import { Icon } from './Icon'
import { Input } from './Input'

type Props = {
  dial: string
  national: string
  onDialChange: (dial: string) => void
  onNationalChange: (national: string) => void
  required?: boolean
  id?: string
  'aria-describedby'?: string
}

/**
 * Country prefix + national number. The closed prefix select shows only the dial code
 * (e.g. +389) to stay compact; its options and accessible value keep the country names.
 */
export function PhoneInput({ dial, national, onDialChange, onNationalChange, required, id, ...aria }: Props) {
  const { t } = useTranslation(['common', 'auth'])

  return (
    <div className="flex gap-2">
      <span className="relative inline-flex w-[6.5rem] shrink-0">
        <select
          aria-label={t('common:phoneCountryCode', { defaultValue: 'Country code' })}
          className="min-h-12 w-full appearance-none rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] pl-4 pr-8 text-base text-transparent transition-colors hover:border-[var(--color-text-soft)] focus:border-[var(--color-text)] [&>option]:text-[var(--color-text)]"
          value={dial}
          onChange={(e) => onDialChange(e.target.value)}
        >
          {COUNTRY_DIAL_CODES.map((c) => (
            <option key={c.iso} value={c.dial}>
              {t(`common:dialCodes.${c.iso}`, { defaultValue: `${c.iso} ${c.dial}` })}
            </option>
          ))}
        </select>
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base tabular-nums text-[var(--color-text)]">
          {dial}
        </span>
        <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
      </span>
      <Input
        id={id}
        required={required}
        value={national}
        onChange={(e) => onNationalChange(e.target.value)}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        className="min-w-0 flex-1"
        aria-label={id ? undefined : t('auth:phone')}
        {...aria}
      />
    </div>
  )
}

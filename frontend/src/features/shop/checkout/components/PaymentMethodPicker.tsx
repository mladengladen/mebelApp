import { useTranslation } from 'react-i18next'
import { RadioCard } from '../../../../components/ui/RadioCard'
import { CARD, COD } from '../constants/checkoutMethods'

/** Cash on delivery or card. */
export function PaymentMethodPicker({ value, onChange }: { value: number; onChange: (method: number) => void }) {
  const { t } = useTranslation('checkout')

  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="sr-only">{t('paymentMethod')}</legend>
      <RadioCard
        name="paymentMethod"
        icon="cash"
        title={t('cod')}
        description={t('codDesc')}
        checked={value === COD}
        onChange={() => onChange(COD)}
      />
      <RadioCard
        name="paymentMethod"
        icon="card"
        title={t('card')}
        description={t('cardDesc')}
        checked={value === CARD}
        onChange={() => onChange(CARD)}
      />
    </fieldset>
  )
}

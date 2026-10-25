import { useTranslation } from 'react-i18next'
import { RadioCard } from '../../../../components/ui/RadioCard'
import { usePublicSettings } from '../../../../hooks/usePublicSettings'
import { DELIVERY, PICKUP } from '../constants/checkoutMethods'

/** Delivery or store pickup (pickup only when the shop allows it). */
export function DeliveryMethodPicker({
  value,
  allowStorePickup,
  onChange,
}: {
  value: number
  allowStorePickup: boolean
  onChange: (method: number) => void
}) {
  const { t } = useTranslation('checkout')
  const settings = usePublicSettings()

  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="sr-only">{t('deliveryMethod')}</legend>
      <RadioCard
        name="deliveryMethod"
        icon="truck"
        title={t('delivery')}
        description={t('deliveryDesc')}
        checked={value === DELIVERY}
        onChange={() => onChange(DELIVERY)}
      />
      {allowStorePickup ? (
        <RadioCard
          name="deliveryMethod"
          icon="pin"
          title={t('pickup')}
          description={settings?.storeAddress ? t('pickupDesc', { address: settings.storeAddress }) : t('pickupDescNoAddress')}
          checked={value === PICKUP}
          onChange={() => onChange(PICKUP)}
        />
      ) : null}
    </fieldset>
  )
}

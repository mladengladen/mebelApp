import { useTranslation } from 'react-i18next'
import { FormField } from '../../../../components/ui/FormField'
import { Input } from '../../../../components/ui/Input'
import { Select } from '../../../../components/ui/Select'

type Setter = (value: string) => void

/** Delivery address. Only the settlement is required; the rest is optional detail for the courier. */
export function AddressFields({
  settlements,
  settlementId,
  setSettlementId,
  street,
  setStreet,
  streetNumber,
  setStreetNumber,
  buildingNumber,
  setBuildingNumber,
  blockEntrance,
  setBlockEntrance,
  apartment,
  setApartment,
}: {
  settlements: { id: number; name: string }[]
  settlementId: number
  setSettlementId: (id: number) => void
  street: string
  setStreet: Setter
  streetNumber: string
  setStreetNumber: Setter
  buildingNumber: string
  setBuildingNumber: Setter
  blockEntrance: string
  setBlockEntrance: Setter
  apartment: string
  setApartment: Setter
}) {
  const { t } = useTranslation(['checkout', 'auth'])

  return (
    <div className="grid gap-5 sm:grid-cols-6">
      <FormField label={t('auth:settlement')} required className="sm:col-span-6">
        {(field) => (
          <Select
            {...field}
            className="w-full"
            required
            value={settlementId}
            onChange={(e) => setSettlementId(Number(e.target.value))}
          >
            <option value={0}>{t('checkout:selectSettlement')}</option>
            {settlements.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField label={t('auth:street')} className="sm:col-span-4">
        {(field) => <Input {...field} value={street} onChange={(e) => setStreet(e.target.value)} autoComplete="address-line1" />}
      </FormField>
      <FormField label={t('auth:streetNumber')} className="sm:col-span-2">
        {(field) => <Input {...field} value={streetNumber} onChange={(e) => setStreetNumber(e.target.value)} />}
      </FormField>
      <FormField label={t('checkout:buildingNumber')} className="sm:col-span-2">
        {(field) => <Input {...field} value={buildingNumber} onChange={(e) => setBuildingNumber(e.target.value)} />}
      </FormField>
      <FormField label={t('checkout:blockEntrance')} className="sm:col-span-2">
        {(field) => <Input {...field} value={blockEntrance} onChange={(e) => setBlockEntrance(e.target.value)} />}
      </FormField>
      <FormField label={t('checkout:apartment')} className="sm:col-span-2">
        {(field) => <Input {...field} value={apartment} onChange={(e) => setApartment(e.target.value)} />}
      </FormField>
    </div>
  )
}

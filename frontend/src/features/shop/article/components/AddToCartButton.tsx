import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Icon } from '../../../../components/ui/Icon'

/** Primary add action; switches to a check mark briefly after adding. */
export function AddToCartButton({
  canAdd,
  added,
  needsCombination = false,
  onAdd,
  className,
}: {
  canAdd: boolean
  added: boolean
  /** Options are offered but no matching variant is selected yet. */
  needsCombination?: boolean
  onAdd: () => void
  className?: string
}) {
  const { t } = useTranslation('catalog')
  return (
    <Button type="button" size="lg" className={className} disabled={!canAdd} onClick={onAdd}>
      {added ? <Icon name="check" size={16} /> : null}
      {needsCombination ? t('chooseOptionsCta') : added ? t('addedToCart') : t('addToCart')}
    </Button>
  )
}

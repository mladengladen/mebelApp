import { clsx } from 'clsx'
import { Price, type PriceDto } from '../../../../components/price/Price'
import { AddToCartButton } from './AddToCartButton'

/**
 * Phone and tablet bar that keeps the price and Add to cart reachable once the main
 * button has scrolled away. Hidden from assistive tech while off screen.
 */
export function StickyAddToCartBar({
  visible,
  name,
  price,
  canAdd,
  added,
  needsCombination,
  onAdd,
}: {
  visible: boolean
  needsCombination?: boolean
  name: string
  price: PriceDto
  canAdd: boolean
  added: boolean
  onAdd: () => void
}) {
  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={clsx(
        'fixed inset-x-0 bottom-0 z-[var(--z-header)] border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] transition-transform duration-[var(--duration-slow)] ease-[var(--ease-luxe)] lg:hidden',
        visible ? 'translate-y-0' : 'translate-y-full',
      )}
    >
      <div className="container-page flex items-center gap-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-tight">{name}</p>
          <Price price={price} className="text-sm" />
        </div>
        <AddToCartButton canAdd={canAdd} added={added} needsCombination={needsCombination} onAdd={onAdd} className="shrink-0" />
      </div>
    </div>
  )
}

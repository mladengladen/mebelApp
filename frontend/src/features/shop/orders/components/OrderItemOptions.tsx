type OrderItemOptionsSource = {
  dimensions?: string | null
  color?: string | null
  fabric?: string | null
  material?: string | null
}

/** Material / fabric / color / dimensions for an order line (already localized by the API). */
export function OrderItemOptions({ item, className }: { item: OrderItemOptionsSource; className?: string }) {
  const parts = [item.material, item.fabric, item.color, item.dimensions].filter(
    (p): p is string => Boolean(p?.trim()),
  )
  if (!parts.length) return null
  return <p className={className}>{parts.join(' · ')}</p>
}

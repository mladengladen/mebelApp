import { useEffect, useState } from 'react'
import { useCart } from '../../../../lib/cart/CartContext'
import type { ArticleDetailsDto, ArticleVariantDto } from '../../types/catalog'

const CONFIRMATION_MS = 3000

/** Adds one of the selected variant to the cart and shows a short confirmation. */
export function useAddToCart(article: ArticleDetailsDto, selected: ArticleVariantDto | null) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)
  const canAdd = selected != null

  useEffect(() => {
    if (!added) return
    const id = window.setTimeout(() => setAdded(false), CONFIRMATION_MS)
    return () => window.clearTimeout(id)
  }, [added])

  function add() {
    if (!selected || !canAdd) return
    const image = selected.image ?? article.images
    addItem({
      variantId: selected.id,
      quantity: 1,
      articleSlug: article.slug,
      articleName: article.name,
      finalPrice: selected.price.finalPrice,
      imageUrl: image.thumbnail ?? image.card ?? article.images.thumbnail ?? article.images.card,
    })
    setAdded(true)
  }

  return { add, added, canAdd }
}

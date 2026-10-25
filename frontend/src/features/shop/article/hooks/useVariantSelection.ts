import { useMemo, useState } from 'react'
import type { ArticleDetailsDto } from '../../types/catalog'

export type OptionKind = 'size' | 'color' | 'angle'

/**
 * Size / color / angle picker state. It starts on the first variant and only matches
 * combinations the article really has; prices and stock come from the matched variant.
 * Mount it once per article (the page keys it by article id).
 */
export function useVariantSelection(article: ArticleDetailsDto) {
  const first = article.variants[0]
  const [sizeId, setSizeId] = useState<number | null>(first?.sizeId ?? null)
  const [colorId, setColorId] = useState<number | null>(first?.colorId ?? null)
  const [angleId, setAngleId] = useState<number | null>(first?.angleId ?? null)

  const selected = useMemo(
    () =>
      article.variants.find(
        (v) =>
          (sizeId == null || v.sizeId === sizeId || (v.sizeId == null && !article.availableSizes.length)) &&
          (colorId == null || v.colorId === colorId || (v.colorId == null && !article.availableColors.length)) &&
          (angleId == null || v.angleId === angleId || (v.angleId == null && !article.availableAngles.length)),
      ) ?? null,
    [article, sizeId, colorId, angleId],
  )

  /** Whether an option can be picked with the other current choices (an in-stock variant exists). */
  function optionAvailable(kind: OptionKind, id: number) {
    return article.variants.some((v) => {
      if (kind === 'size' && v.sizeId !== id) return false
      if (kind === 'color' && v.colorId !== id) return false
      if (kind === 'angle' && v.angleId !== id) return false
      if (kind !== 'size' && sizeId != null && article.availableSizes.length && v.sizeId !== sizeId) return false
      if (kind !== 'color' && colorId != null && article.availableColors.length && v.colorId !== colorId) return false
      if (kind !== 'angle' && angleId != null && article.availableAngles.length && v.angleId !== angleId) return false
      return v.stockState.state !== 'OutOfStock'
    })
  }

  const chosen = { size: sizeId, color: colorId, angle: angleId }
  const choose = { size: setSizeId, color: setColorId, angle: setAngleId }

  return { selected, chosen, choose, optionAvailable }
}

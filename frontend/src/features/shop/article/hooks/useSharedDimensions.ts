import { useMemo } from 'react'
import type { ArticleDetailsDto, ArticleVariantDto, DimensionsDto } from '../../types/catalog'

/**
 * The size to show in Details. A picked variant shows its own; before that, the size every
 * active variant still matching the current color / fabric choice shares (usually the article
 * defaults). When those variants differ in size, nothing is shown until one is picked.
 */
export function useSharedDimensions(
  article: ArticleDetailsDto,
  selected: ArticleVariantDto | null,
  chosen: { color: number | null; fabric: number | null },
): DimensionsDto | null {
  return useMemo(() => {
    if (selected) return selected
    const candidates = article.variants.filter(
      (v) =>
        v.isActive &&
        (chosen.color == null || v.colorId === chosen.color) &&
        (chosen.fabric == null || v.fabricId === chosen.fabric),
    )
    const [first, ...rest] = candidates
    if (!first) return null
    const same = rest.every((v) => v.width === first.width && v.height === first.height && v.depth === first.depth)
    return same ? { width: first.width, height: first.height, depth: first.depth } : null
  }, [article.variants, selected, chosen.color, chosen.fabric])
}

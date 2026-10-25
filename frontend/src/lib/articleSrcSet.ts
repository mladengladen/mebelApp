import { ARTICLE_IMAGE_WIDTHS } from '../constants/images'

export type ArticleImages = { thumbnail: string | null; card: string | null; full: string | null }

/** Builds a `srcset` from the API's three image versions, skipping any that are missing. */
export function articleSrcSet(images: ArticleImages): string | undefined {
  const parts = (['thumbnail', 'card', 'full'] as const)
    .map((key) => (images[key] ? `${images[key]} ${ARTICLE_IMAGE_WIDTHS[key]}w` : null))
    .filter((part): part is string => part != null)
  return parts.length > 0 ? parts.join(', ') : undefined
}

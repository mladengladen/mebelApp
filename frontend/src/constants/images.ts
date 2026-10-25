/**
 * Max widths of the three WebP versions the API generates per article image.
 * They mirror the backend `Images` options (ThumbnailMaxWidth / CardMaxWidth / FullMaxWidth)
 * and are only used as `srcset` width hints, so a mismatch costs bandwidth, never correctness.
 */
export const ARTICLE_IMAGE_WIDTHS = {
  thumbnail: 200,
  card: 600,
  full: 1600,
} as const

/** `sizes` for product cards in the 2 / 3 / 4 column grid. */
export const ARTICLE_CARD_SIZES = '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw'

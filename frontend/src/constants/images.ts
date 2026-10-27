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

/** Product photos are 3:2 everywhere (cards, details, cart); promo banners are 3:1. */
export const ARTICLE_IMAGE_ASPECT = 3 / 2
export const BANNER_ASPECT = 3 / 1

/** `sizes` for product cards in the 2 / 3 / 4 column grid. */
export const ARTICLE_CARD_SIZES = '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw'

/** Admin crop presets: frame ratio plus the exact pixel size of the exported image. */
export const IMAGE_CROP_PRESETS = {
  article: { aspect: 3 / 2, width: 1200, height: 800 },
  promo: { aspect: 3 / 1, width: 1800, height: 600 },
} as const

export type ImageCropPresetName = keyof typeof IMAGE_CROP_PRESETS

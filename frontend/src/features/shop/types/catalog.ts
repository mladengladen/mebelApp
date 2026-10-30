// Shapes of the shop catalog responses (mirror CatalogDtos on the API).
import type { PriceDto } from '../../../components/price/Price'
import type { ArticleImages } from '../../../lib/articleSrcSet'

export type StockStateDto = { state: string; stockLeft: number | null }

export type ArticleCardDto = {
  id: number
  name: string
  slug: string
  categorySlug?: string
  images: ArticleImages
  imageFillColor?: string | null
  /** Color of the variant whose image is shown; use as `?color=` on the article link. */
  preselectColorId?: number | null
  price: PriceDto
  showFrom: boolean
  /** Kept for API compat; stock is unused — treat as always available. */
  stockState?: StockStateDto
  hasPromotion: boolean
}

export type CategoryDto = { id: number; name: string; slug: string; children: CategoryDto[] }

export type FilterOption = { id: number; name: string; hexCode?: string | null }

/** Fabric option with optional swatch image (falls back to hexCode). */
export type FabricOption = FilterOption & { imageUrl?: string | null }

export type RangeDto = { min: number | null; max: number | null }

/**
 * Normalized filter values for the current category scope.
 * Built from the API's flat FilterOptionsDto (priceMin/Max, widthMin/Max, …).
 */
export type FilterOptionsDto = {
  colors: FilterOption[]
  materials?: FilterOption[]
  fabricMaterials?: FilterOption[]
  fabrics?: FilterOption[]
  width: RangeDto
  height: RangeDto
  depth: RangeDto
  price: RangeDto
  hasInStock?: boolean
}

export type DimensionsDto = { width: number | null; height: number | null; depth: number | null }

export type ArticleGalleryItem = {
  id: number
  sortOrder: number
  images: ArticleImages
  fillColor?: string | null
}

export type ArticleVariantDto = {
  id: number
  name?: string | null
  sku: string
  /** Material of the fabric (combo axis). Structure materials are article-level only. */
  fabricMaterialId?: number | null
  fabricMaterialName?: string | null
  fabricId?: number | null
  fabricName?: string | null
  colorId: number | null
  colorName?: string | null
  width: number | null
  height: number | null
  depth: number | null
  dimensions?: string | null
  isDefault: boolean
  imageId?: number | null
  /** Ordered gallery image ids for this variant. */
  imageIds?: number[] | null
  /** The variant's own gallery image; null means use the article default image. */
  image?: ArticleImages | null
  imageFillColor?: string | null
  price: PriceDto
  /** Kept for API compat; unused in UI. */
  stockState?: StockStateDto
  isActive: boolean
}

export type ArticleDetailsDto = {
  id: number
  name: string
  slug: string
  description: string | null
  categoryName: string
  categorySlug: string
  images: ArticleImages
  imageFillColor?: string | null
  gallery: ArticleGalleryItem[]
  specifications: { key: string; value: string }[]
  /** Structure of the furniture (article-level). */
  availableMaterials?: FilterOption[]
  /** Materials of fabrics offered for variants. */
  availableFabricMaterials?: FilterOption[]
  availableFabrics: FabricOption[]
  availableColors: FilterOption[]
  variants: ArticleVariantDto[]
  defaultVariantId?: number | null
  price: PriceDto
  showFrom: boolean
  stockState?: StockStateDto
}

export type SearchSuggestions = {
  articles: {
    id: number
    name: string
    slug: string
    categorySlug?: string
    thumbnailUrl?: string | null
    price?: PriceDto
    /** When the query matched a colour/variant, open the article with that colour selected. */
    preselectColorId?: number | null
  }[]
  categories: { id: number; name: string; slug: string; parentName?: string | null }[]
}

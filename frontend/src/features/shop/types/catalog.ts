// Shapes of the shop catalog responses (mirror CatalogDtos on the API).
import type { PriceDto } from '../../../components/price/Price'
import type { ArticleImages } from '../../../lib/articleSrcSet'

export type StockStateDto = { state: string; stockLeft: number | null }

export type ArticleCardDto = {
  id: number
  name: string
  slug: string
  images: ArticleImages
  price: PriceDto
  showFrom: boolean
  stockState: StockStateDto
  hasPromotion: boolean
}

export type CategoryDto = { id: number; name: string; slug: string; children: CategoryDto[] }

export type FilterOption = { id: number; name: string; hexCode?: string | null }

export type FilterOptionsDto = { colors: FilterOption[]; sizes: FilterOption[]; angles: FilterOption[] }

export type ArticleVariantDto = {
  id: number
  sku: string
  sizeId: number | null
  colorId: number | null
  angleId: number | null
  price: PriceDto
  stockState: StockStateDto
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
  attributes: { key: string; value: string }[]
  availableSizes: FilterOption[]
  availableColors: FilterOption[]
  availableAngles: FilterOption[]
  variants: ArticleVariantDto[]
  price: PriceDto
  showFrom: boolean
  stockState: StockStateDto
}

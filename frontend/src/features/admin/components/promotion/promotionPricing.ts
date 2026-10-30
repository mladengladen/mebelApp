/** Pure pricing helpers for the admin promotion article table. */

export const DISCOUNT_PERCENT = 1
export const DISCOUNT_FIXED = 3

export function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function fmt(n: number): string {
  return round2(n).toFixed(2)
}

/** Final price from an original price and a percent discount. */
export function finalFrom(original: number, percent: number): number {
  const p = clamp(percent, 0, 100)
  return round2(original * (1 - p / 100))
}

/** Percent discount from an original price and a final price. */
export function pctFrom(original: number, finalPrice: number): number {
  if (original <= 0) return 0
  const final = clamp(finalPrice, 0, original)
  return round2(((original - final) / original) * 100)
}

export function amountFrom(original: number, finalPrice: number): number {
  return round2(Math.max(0, original - finalPrice))
}

export type PricedDiscount = {
  percent: number
  final: number
  amount: number
}

export function pricedFromRow(original: number, discountType: number, value: number): PricedDiscount {
  if (discountType === DISCOUNT_FIXED) {
    const final = clamp(value, 0, original)
    return { percent: pctFrom(original, final), final, amount: amountFrom(original, final) }
  }
  const percent = clamp(value, 0, 100)
  const final = finalFrom(original, percent)
  return { percent, final, amount: amountFrom(original, final) }
}

export type PromotionArticleRow = {
  articleId: number
  name: string
  originalPrice: number
  discountType: number
  value: number
}

export type CatalogArticleOption = {
  id: number
  name: string
  price: number
}

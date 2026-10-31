import type { CategoryDto } from '../../types/catalog'

/** The top-level category for a slug: the category itself, or the parent of a subcategory. */
export function findParentCategory(categories: CategoryDto[], slug: string): CategoryDto | null {
  if (!slug) return null
  return categories.find((c) => c.slug === slug || c.children?.some((ch) => ch.slug === slug)) ?? null
}

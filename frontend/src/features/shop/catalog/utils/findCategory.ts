import type { CategoryDto } from '../../types/catalog'

/** Finds a category or subcategory by slug in the category tree. */
export function findCategory(categories: CategoryDto[], slug: string): CategoryDto | null {
  for (const c of categories) {
    if (c.slug === slug) return c
    const child = c.children?.find((ch) => ch.slug === slug)
    if (child) return child
  }
  return null
}

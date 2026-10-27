import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { SearchableSelect } from '../../../components/ui/SearchableSelect'
import type { AdminCategory } from '../api/adminCatalogApi'

const byOrder = (a: AdminCategory, b: AdminCategory) => a.sortOrder - b.sortOrder || a.id - b.id
const toOption = (c: AdminCategory) => ({ value: c.id, labelMk: c.name, labelEn: c.nameEn })

/**
 * Searchable Category dropdown; when the chosen category has subcategories a searchable
 * Subcategory dropdown appears. The article gets the subcategory when one is picked, else the category.
 */
export function CategoryPicker({
  categories,
  value,
  onChange,
  error,
}: {
  categories: AdminCategory[]
  /** The article's category id (a main category or a subcategory); 0 = none. */
  value: number
  onChange: (categoryId: number) => void
  error?: string | null
}) {
  const { t } = useTranslation('admin')
  const chosen = categories.find((c) => c.id === value) ?? null
  // The main category is the parent when a subcategory is selected, otherwise the category itself.
  const mainId = chosen ? (chosen.parentId ?? chosen.id) : null
  const subId = chosen?.parentId != null ? chosen.id : null

  const mains = useMemo(() => categories.filter((c) => c.parentId == null).sort(byOrder).map(toOption), [categories])
  const subs = useMemo(
    () => (mainId == null ? [] : categories.filter((c) => c.parentId === mainId).sort(byOrder).map(toOption)),
    [categories, mainId],
  )

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SearchableSelect
        label={t('categoryLabel')}
        required
        options={mains}
        value={mainId}
        error={error}
        onChange={(id) => onChange(id ?? 0)}
      />
      {subs.length > 0 ? (
        <SearchableSelect
          label={t('subcategoryLabel')}
          options={subs}
          value={subId}
          clearable
          placeholder={t('noSubcategory')}
          // Clearing the subcategory puts the article back directly under the main category.
          onChange={(id) => onChange(id ?? (mainId as number))}
        />
      ) : null}
    </div>
  )
}

import { useMemo, useState } from 'react'
import type { ArticleDetailsDto, ArticleVariantDto, FabricOption, FilterOption } from '../../types/catalog'

const sameId = (a: number | null | undefined, b: number | null | undefined) => (a ?? null) === (b ?? null)

/**
 * Color-first picker: choose a colour, then a fabric available in that colour.
 * Fabric material is derived from the matching variant (shown in the fabric hover card).
 */
export function useVariantSelection(article: ArticleDetailsDto, initialColorId: number | null = null) {
  const start = useMemo<ArticleVariantDto | undefined>(() => {
    const active = article.variants.filter((v) => v.isActive)
    const pool = active.length ? active : article.variants
    const byColor = initialColorId != null ? pool.filter((v) => v.colorId === initialColorId) : []
    return byColor.find((v) => v.isDefault) ?? byColor[0] ?? pool.find((v) => v.isDefault) ?? pool[0]
  }, [article.variants, initialColorId])

  const colors = article.availableColors ?? []
  const allFabrics = article.availableFabrics ?? []
  const fabricMaterials = article.availableFabricMaterials ?? []
  const hasColors = colors.length > 0
  const hasFabrics = allFabrics.length > 0

  const [colorId, setColorId] = useState<number | null>(start?.colorId ?? null)
  const [fabricId, setFabricId] = useState<number | null>(start?.fabricId ?? null)

  /** Fabrics that appear on at least one active variant with the chosen colour (or any fabric if no colours). */
  const fabricsForColor = useMemo(() => {
    if (!hasFabrics) return [] as FabricOption[]
    if (!hasColors || colorId == null) {
      // No colour axis: show every fabric; with colours, wait until one is chosen.
      return hasColors ? [] : allFabrics
    }
    const ids = new Set(
      article.variants
        .filter((v) => v.isActive && sameId(v.colorId, colorId) && v.fabricId != null)
        .map((v) => v.fabricId!),
    )
    return allFabrics.filter((f) => ids.has(f.id))
  }, [article.variants, allFabrics, colorId, hasColors, hasFabrics])

  const selected = useMemo(() => {
    const active = article.variants.filter((v) => v.isActive)
    const pool = active.length ? active : article.variants
    return (
      pool.find(
        (v) =>
          (!hasColors || sameId(v.colorId, colorId)) &&
          (!hasFabrics || sameId(v.fabricId, fabricId)),
      ) ?? null
    )
  }, [article.variants, colorId, fabricId, hasColors, hasFabrics])

  function chooseColor(id: number) {
    setColorId(id)
    const ofColor = article.variants.filter((v) => v.isActive && sameId(v.colorId, id))
    const keep = ofColor.find((v) => sameId(v.fabricId, fabricId)) ?? ofColor.find((v) => v.isDefault) ?? ofColor[0]
    setFabricId(keep?.fabricId ?? null)
  }

  function chooseFabric(id: number) {
    setFabricId(id)
    if (!hasColors) return
    const ofFab = article.variants.filter((v) => v.isActive && sameId(v.fabricId, id))
    const keep = ofFab.find((v) => sameId(v.colorId, colorId)) ?? ofFab[0]
    if (keep?.colorId != null) setColorId(keep.colorId)
  }

  /** Labels for a fabric-color swatch (in the current product-colour context). */
  function fabricContext(fabricOptionId: number): {
    material: string | null
    fabricColor: string | null
    color: string | null
  } {
    const v =
      article.variants.find(
        (x) =>
          x.isActive &&
          sameId(x.fabricId, fabricOptionId) &&
          (!hasColors || sameId(x.colorId, colorId)),
      ) ?? article.variants.find((x) => x.isActive && sameId(x.fabricId, fabricOptionId))
    const fabricOpt = allFabrics.find((f) => f.id === fabricOptionId)
    return {
      material:
        v?.fabricMaterialName ??
        fabricMaterials.find((m) => m.id === v?.fabricMaterialId)?.name ??
        null,
      fabricColor: v?.fabricName ?? fabricOpt?.name ?? null,
      color: v?.colorName ?? colors.find((c) => c.id === v?.colorId)?.name ?? null,
    }
  }

  const needsCombination =
    !selected &&
    ((hasColors && colorId == null) || (hasFabrics && (hasColors ? colorId != null && fabricId == null : fabricId == null)))

  return {
    selected,
    chosen: { color: colorId, fabric: fabricId },
    choose: {
      color: (id: number | string) => chooseColor(Number(id)),
      fabric: (id: number | string) => chooseFabric(Number(id)),
    },
    colors: colors as FilterOption[],
    fabrics: fabricsForColor,
    fabricContext,
    hasColors,
    hasFabrics,
    needsCombination,
    /** True once a colour is picked (or the article has no colour axis). */
    showFabrics: hasFabrics && (!hasColors || colorId != null),
  }
}

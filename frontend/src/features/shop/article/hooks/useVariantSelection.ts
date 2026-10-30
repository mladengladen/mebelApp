import { useMemo, useState } from 'react'
import type { ArticleDetailsDto, FabricOption, FilterOption } from '../../types/catalog'

const sameId = (a: number | null | undefined, b: number | null | undefined) => (a ?? null) === (b ?? null)

/**
 * Color-first picker: choose a colour, then a fabric available in that colour.
 * Filters start unselected (unless ?color= is provided). Fabric material is derived
 * from the matching variant (shown in the fabric hover card).
 */
export function useVariantSelection(article: ArticleDetailsDto, initialColorId: number | null = null) {
  const colors = article.availableColors ?? []
  const allFabrics = article.availableFabrics ?? []
  const fabricMaterials = article.availableFabricMaterials ?? []
  const hasColors = colors.length > 0
  const hasFabrics = allFabrics.length > 0

  const [colorId, setColorId] = useState<number | null>(() =>
    initialColorId != null && colors.some((c) => c.id === initialColorId) ? initialColorId : null,
  )
  const [fabricId, setFabricId] = useState<number | null>(null)

  /** When a colour is selected, only fabrics on variants of that colour; otherwise all fabrics. */
  const fabricsForColor = useMemo(() => {
    if (!hasFabrics) return [] as FabricOption[]
    if (!hasColors || colorId == null) return allFabrics
    const ids = new Set(
      article.variants
        .filter((v) => v.isActive && sameId(v.colorId, colorId) && v.fabricId != null)
        .map((v) => v.fabricId!),
    )
    return allFabrics.filter((f) => ids.has(f.id))
  }, [article.variants, allFabrics, colorId, hasColors, hasFabrics])

  const selected = useMemo(() => {
    // Require every present axis to be chosen before resolving a variant.
    if (hasColors && colorId == null) return null
    if (hasFabrics && fabricId == null) return null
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
    if (colorId === id) {
      setColorId(null)
      return
    }
    setColorId(id)
    const ofColor = article.variants.filter((v) => v.isActive && sameId(v.colorId, id))
    const keep = ofColor.find((v) => sameId(v.fabricId, fabricId))
    if (!keep && fabricId != null) setFabricId(null)
  }

  function chooseFabric(id: number) {
    if (fabricId === id) {
      setFabricId(null)
      return
    }
    setFabricId(id)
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
          (!hasColors || colorId == null || sameId(x.colorId, colorId)),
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
    ((hasColors && colorId == null) || (hasFabrics && fabricId == null))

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
    /** Fabrics stay visible even when colour is unselected (shows every fabric). */
    showFabrics: hasFabrics,
  }
}

import type { UpsertAdminVariant } from '../api/adminCatalogApi'

export type GalleryItem = {
  key: string
  id: number | null
  stagingId?: string | null
  file: File | null
  url: string | null
  fillColor?: string | null
}

/** One axis value: null means explicit "None". Fabric material = material of the fabric (not structure). */
export type ComboAxis = { fabricMaterialId: number | null; fabricId: number | null; colorId: number | null }

/** A variant row as typed in the form (numbers stay strings so half-typed values survive). */
export type VariantDraft = ComboAxis & {
  rowKey: string
  id: number | null
  name: string
  sku: string
  customSku: string
  /** Empty = use article defaults. */
  customWidth: string
  customHeight: string
  customDepth: string
  customPrice: string
  showCustomDims: boolean
  showCustomPrice: boolean
  isActive: boolean
  isDefault: boolean
  /** Ordered gallery item keys linked to this variant. */
  imageKeys: string[]
  /** Client-only: which combination section owns this variant. */
  combinationId: string | null
  rowVersionBase64: string | null
  removed: boolean
}

/** One article-level combination group (cartesian product of selected axis values). */
export type CombinationDraft = {
  id: string
  /** Optional admin-facing label for this combination group. */
  name: string
  fabricMaterialIds: (number | null)[]
  fabricIds: (number | null)[]
  colorIds: (number | null)[]
  /** True after the user has pressed Done at least once. */
  applied: boolean
}

export type SpecRow = { rowKey: string; key: string; keyEn: string; value: string; valueEn: string }

export type ArticleDefaults = {
  width: string
  height: string
  depth: string
  price: string
}

let counter = 0
export const newKey = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter += 1)}`

export const emptyVariant = (isDefault = false, combinationId: string | null = null): VariantDraft => ({
  rowKey: newKey('variant'),
  id: null,
  name: '',
  sku: '',
  customSku: '',
  fabricMaterialId: null,
  fabricId: null,
  colorId: null,
  customWidth: '',
  customHeight: '',
  customDepth: '',
  customPrice: '',
  showCustomDims: false,
  showCustomPrice: false,
  isActive: true,
  isDefault,
  imageKeys: [],
  combinationId,
  rowVersionBase64: null,
  removed: false,
})

export const emptyCombination = (): CombinationDraft => ({
  id: newKey('combo'),
  name: '',
  fabricMaterialIds: [],
  fabricIds: [],
  colorIds: [],
  applied: false,
})

/** Cartesian product of selected axis IDs (null = explicit "None" when that axis is unused). */
export function cartesianCombos(
  fabricMaterialIds: (number | null)[],
  fabricIds: (number | null)[],
  colorIds: (number | null)[],
  opts: { showFabricMaterial: boolean; showFabric: boolean; showColor: boolean },
): ComboAxis[] {
  const mats = opts.showFabricMaterial
    ? fabricMaterialIds.length
      ? fabricMaterialIds
      : ([] as (number | null)[])
    : [null]
  const fabs = opts.showFabric ? (fabricIds.length ? fabricIds : []) : [null]
  const cols = opts.showColor ? (colorIds.length ? colorIds : []) : [null]
  if ((opts.showFabricMaterial && !mats.length) || (opts.showFabric && !fabs.length) || (opts.showColor && !cols.length)) {
    return []
  }
  const out: ComboAxis[] = []
  for (const fabricMaterialId of mats) {
    for (const fabricId of fabs) {
      for (const colorId of cols) {
        out.push({ fabricMaterialId, fabricId, colorId })
      }
    }
  }
  return out
}

/**
 * Diff a combination’s cartesian product against the current variant list.
 * Keeps matching owned/orphan variants (preserves custom fields), soft-deletes owned ones that fall out,
 * creates new rows for missing combos. Skips combos already used by other combinations.
 */
export function applyCombinationDiff(
  list: VariantDraft[],
  combinationId: string,
  products: ComboAxis[],
): VariantDraft[] {
  const productKeys = new Set(products.map(comboKey))
  const claimedByOthers = new Set(
    list
      .filter((v) => !v.removed && v.combinationId != null && v.combinationId !== combinationId)
      .map(comboKey),
  )
  const usable = products.filter((c) => !claimedByOthers.has(comboKey(c)))

  const next = list.map((v) => {
    if (v.removed) return v
    if (v.combinationId === combinationId && !productKeys.has(comboKey(v))) {
      return v.id != null ? { ...v, removed: true } : null
    }
    return v
  }).filter((v): v is VariantDraft => v != null)

  const claimedKeys = new Set<string>()
  const created: VariantDraft[] = []
  const claimed = next.map((v) => {
    if (v.removed) return v
    const key = comboKey(v)
    const match = usable.find((c) => comboKey(c) === key)
    if (!match) return v
    claimedKeys.add(key)
    return v.combinationId === combinationId ? v : { ...v, combinationId }
  })

  for (const combo of usable) {
    const key = comboKey(combo)
    if (claimedKeys.has(key)) continue
    claimedKeys.add(key)
    created.push({ ...emptyVariant(false, combinationId), ...combo })
  }

  return [...claimed, ...created]
}

const num = (value: string): number | null => {
  const n = Number(value.replace(',', '.'))
  return value.trim() !== '' && Number.isFinite(n) ? n : null
}

export const parseNumber = num

/** Stable key for uniqueness (nulls count as a chosen axis value). */
export function comboKey(c: ComboAxis): string {
  return `${c.fabricMaterialId ?? '∅'}|${c.fabricId ?? '∅'}|${c.colorId ?? '∅'}`
}

export function sameCombo(a: ComboAxis, b: ComboAxis): boolean {
  return a.fabricMaterialId === b.fabricMaterialId && a.fabricId === b.fabricId && a.colorId === b.colorId
}

export type NamedOption = { id: number; name: string; hexCode?: string | null }

export function comboLabel(
  c: ComboAxis,
  fabricMaterials: NamedOption[],
  fabrics: NamedOption[],
  colors: NamedOption[],
): string {
  const parts: string[] = []
  if (c.fabricMaterialId != null) {
    const m = fabricMaterials.find((x) => x.id === c.fabricMaterialId)
    if (m) parts.push(m.name)
  }
  if (c.fabricId != null) {
    const f = fabrics.find((x) => x.id === c.fabricId)
    if (f) parts.push(f.name)
  }
  if (c.colorId != null) {
    const col = colors.find((x) => x.id === c.colorId)
    if (col) parts.push(col.name)
  }
  return parts.join(' · ')
}

export function draftFromVariant(v: {
  id?: number | null
  name?: string | null
  sku?: string
  customSku?: string | null
  fabricMaterialId?: number | null
  /** @deprecated old structure material on variant — ignored */
  materialId?: number | null
  fabricId?: number | null
  colorId?: number | null
  customWidth?: number | null
  customHeight?: number | null
  customDepth?: number | null
  customPrice?: number | null
  width?: number | null
  height?: number | null
  depth?: number | null
  price?: number
  isActive: boolean
  isDefault?: boolean
  imageId?: number | null
  imageIds?: number[] | null
  rowVersionBase64?: string | null
}): VariantDraft {
  const text = (n: number | null | undefined) => (n == null ? '' : String(n))
  const customWidth = v.customWidth ?? null
  const customHeight = v.customHeight ?? null
  const customDepth = v.customDepth ?? null
  const customPrice = v.customPrice ?? null
  const imageKeys =
    v.imageIds?.length
      ? v.imageIds.map((id) => `img-${id}`)
      : v.imageId != null
        ? [`img-${v.imageId}`]
        : []
  return {
    rowKey: newKey('variant'),
    id: v.id ?? null,
    name: v.name ?? '',
    sku: v.sku ?? '',
    customSku: v.customSku ?? '',
    fabricMaterialId: v.fabricMaterialId ?? null,
    fabricId: v.fabricId ?? null,
    colorId: v.colorId ?? null,
    customWidth: text(customWidth),
    customHeight: text(customHeight),
    customDepth: text(customDepth),
    customPrice: text(customPrice),
    showCustomDims: customWidth != null || customHeight != null || customDepth != null,
    showCustomPrice: customPrice != null,
    isActive: v.isActive,
    isDefault: Boolean(v.isDefault),
    imageKeys,
    combinationId: null,
    rowVersionBase64: v.rowVersionBase64 ?? null,
    removed: false,
  }
}

export function variantToApi(
  d: VariantDraft,
  imageIds: Map<string, number>,
  stagingIds: Map<string, string> = new Map(),
): UpsertAdminVariant {
  const images = d.imageKeys.map((key) => {
    const id = imageIds.get(key) ?? null
    const stagingId = !id ? (stagingIds.get(key) ?? null) : null
    return { id, stagingId }
  })
  // Keep legacy single-image fields for older API clients during transition.
  const first = images[0]
  return {
    id: d.id,
    name: d.name.trim() || null,
    customSku: d.customSku.trim() || null,
    fabricMaterialId: d.fabricMaterialId,
    fabricId: d.fabricId,
    colorId: d.colorId,
    customWidth: d.showCustomDims ? num(d.customWidth) : null,
    customHeight: d.showCustomDims ? num(d.customHeight) : null,
    customDepth: d.showCustomDims ? num(d.customDepth) : null,
    customPrice: d.showCustomPrice ? num(d.customPrice) : null,
    isActive: d.isActive,
    isDefault: d.isDefault,
    imageId: first?.id ?? null,
    imageStagingId: first?.stagingId ?? null,
    images,
    rowVersionBase64: d.rowVersionBase64,
    delete: d.removed,
  }
}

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
  imageKey: string | null
  rowVersionBase64: string | null
  removed: boolean
}

export type SpecRow = { rowKey: string; key: string; value: string }

export type ArticleDefaults = {
  width: string
  height: string
  depth: string
  price: string
}

let counter = 0
export const newKey = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter += 1)}`

export const emptyVariant = (isDefault = false): VariantDraft => ({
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
  imageKey: null,
  rowVersionBase64: null,
  removed: false,
})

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
  rowVersionBase64?: string | null
}): VariantDraft {
  const text = (n: number | null | undefined) => (n == null ? '' : String(n))
  const customWidth = v.customWidth ?? null
  const customHeight = v.customHeight ?? null
  const customDepth = v.customDepth ?? null
  const customPrice = v.customPrice ?? null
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
    imageKey: v.imageId != null ? `img-${v.imageId}` : null,
    rowVersionBase64: v.rowVersionBase64 ?? null,
    removed: false,
  }
}

export function variantToApi(
  d: VariantDraft,
  imageIds: Map<string, number>,
  stagingIds: Map<string, string> = new Map(),
): UpsertAdminVariant {
  const imageId = d.imageKey ? (imageIds.get(d.imageKey) ?? null) : null
  const imageStagingId = d.imageKey && !imageId ? (stagingIds.get(d.imageKey) ?? null) : null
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
    imageId,
    imageStagingId,
    rowVersionBase64: d.rowVersionBase64,
    delete: d.removed,
  }
}

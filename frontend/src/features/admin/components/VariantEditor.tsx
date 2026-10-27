import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Button } from '../../../components/ui/Button'
import { FormField } from '../../../components/ui/FormField'
import { Input } from '../../../components/ui/Input'
import { comboLabel, type ComboAxis, type GalleryItem, type NamedOption, type VariantDraft } from './articleFormTypes'
import { CombinationPicker } from './CombinationPicker'
import { DimensionInputs } from './DimensionInputs'
import { ImageCropPicker } from './ImageCropPicker'

/** One variant: name, combination, optional custom dims/price, image, default flag. */
export function VariantEditor({
  draft,
  index,
  fabricMaterials,
  fabrics,
  colors,
  siblings,
  gallery,
  comboError,
  onChange,
  onSpawnCombos,
  onMakeDefault,
  onRemove,
  onUploadImage,
  onCustomSkuBlur,
  skuError,
  disabled,
}: {
  draft: VariantDraft
  index: number
  fabricMaterials: NamedOption[]
  fabrics: NamedOption[]
  colors: NamedOption[]
  siblings: VariantDraft[]
  gallery: GalleryItem[]
  comboError?: string | null
  onChange: (patch: Partial<VariantDraft>) => void
  /** Extra combinations from multi-select → new variant rows. */
  onSpawnCombos?: (combos: ComboAxis[]) => void
  onMakeDefault: () => void
  onRemove: () => void
  onUploadImage: (file: File) => void
  onCustomSkuBlur: () => void
  skuError?: string | null
  disabled?: boolean
}) {
  const { t } = useTranslation('admin')
  const id = useId()
  const effectiveSku = draft.customSku.trim() || draft.sku
  const selectedImage = gallery.find((g) => g.key === draft.imageKey) ?? null
  const title = useMemo(() => {
    const combo = comboLabel(draft, fabricMaterials, fabrics, colors)
    const base = draft.name.trim() || t('variantN', { n: index + 1 })
    return combo ? `${base} · ${combo}` : base
  }, [draft, fabricMaterials, fabrics, colors, index, t])

  return (
    <div className="space-y-4 rounded-[var(--radius-md)] border border-[var(--color-border)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{title}</h3>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={draft.isDefault}
            disabled={disabled}
            onChange={(e) => e.target.checked && onMakeDefault()}
          />
          {t('defaultVariant')}
        </label>
      </div>

      <FormField label={t('variantName')}>
        {(control) => (
          <Input
            {...control}
            value={draft.name}
            disabled={disabled}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder={t('variantNamePlaceholder')}
          />
        )}
      </FormField>

      <CombinationPicker
        value={{
          fabricMaterialId: draft.fabricMaterialId,
          fabricId: draft.fabricId,
          colorId: draft.colorId,
        }}
        fabricMaterials={fabricMaterials}
        fabrics={fabrics}
        colors={colors}
        siblings={siblings}
        variantIndex={index}
        error={comboError}
        disabled={disabled}
        onChange={(combos) => {
          const [first, ...rest] = combos
          if (first) onChange(first)
          if (rest.length) onSpawnCombos?.(rest)
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('sku')} hint={t('skuAutoHint')}>
          {(control) => (
            <Input {...control} value={effectiveSku} readOnly placeholder={t('skuPlaceholder')} className="bg-[var(--color-surface)]" />
          )}
        </FormField>
        <FormField label={t('customSku')} hint={t('customSkuHint')} error={skuError}>
          {(control) => (
            <Input
              {...control}
              value={draft.customSku}
              disabled={disabled}
              onChange={(e) => onChange({ customSku: e.target.value })}
              onBlur={onCustomSkuBlur}
            />
          )}
        </FormField>
      </div>

      <div className="space-y-3">
        {!draft.showCustomPrice ? (
          <Button type="button" variant="ghost" disabled={disabled} onClick={() => onChange({ showCustomPrice: true })}>
            {t('customPrice')}
          </Button>
        ) : (
          <div className="space-y-2">
            <FormField label={t('customPrice')} hint={t('customPriceHint')}>
              {(control) => (
                <Input
                  {...control}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={draft.customPrice}
                  disabled={disabled}
                  onChange={(e) => onChange({ customPrice: e.target.value })}
                />
              )}
            </FormField>
            <Button
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => onChange({ showCustomPrice: false, customPrice: '' })}
            >
              {t('useArticlePrice')}
            </Button>
          </div>
        )}

        {!draft.showCustomDims ? (
          <Button type="button" variant="ghost" disabled={disabled} onClick={() => onChange({ showCustomDims: true })}>
            {t('customDimensions')}
          </Button>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-[var(--color-text-muted)]">{t('customDimensionsHint')}</p>
            <DimensionInputs
              idPrefix={`${id}-dim`}
              value={{ width: draft.customWidth, height: draft.customHeight, depth: draft.customDepth }}
              onChange={(patch) =>
                onChange({
                  customWidth: patch.width ?? draft.customWidth,
                  customHeight: patch.height ?? draft.customHeight,
                  customDepth: patch.depth ?? draft.customDepth,
                })
              }
            />
            <Button
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => onChange({ showCustomDims: false, customWidth: '', customHeight: '', customDepth: '' })}
            >
              {t('useArticleDimensions')}
            </Button>
          </div>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-medium tracking-wide text-[var(--color-text-soft)]">{t('variantImage')}</legend>
        {gallery.length > 0 ? (
          <ul className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('variantImage')}>
            <li>
              <button
                type="button"
                role="radio"
                aria-checked={draft.imageKey == null}
                disabled={disabled}
                onClick={() => onChange({ imageKey: null })}
                className={clsx(
                  'flex aspect-[3/2] w-20 items-center justify-center rounded-[var(--radius-sm)] border text-center text-[0.6875rem] leading-tight text-[var(--color-text-muted)]',
                  draft.imageKey == null
                    ? 'border-[var(--color-text)] shadow-[inset_0_0_0_1px_var(--color-text)]'
                    : 'border-[var(--color-border)]',
                )}
              >
                {t('noVariantImage')}
              </button>
            </li>
            {gallery.map((g, i) => (
              <li key={g.key}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={draft.imageKey === g.key}
                  aria-label={t('pickGalleryImage', { n: i + 1 })}
                  disabled={disabled}
                  onClick={() => onChange({ imageKey: g.key })}
                  className={clsx(
                    'block aspect-[3/2] w-20 overflow-hidden rounded-[var(--radius-sm)] border bg-[var(--color-surface)]',
                    draft.imageKey === g.key
                      ? 'border-[var(--color-text)] shadow-[inset_0_0_0_1px_var(--color-text)]'
                      : 'border-[var(--color-border)]',
                  )}
                >
                  {g.url ? <img src={g.url} alt="" className="h-full w-full object-cover" /> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-[var(--color-text-muted)]">{t('variantImageEmpty')}</p>
        )}
        {selectedImage ? (
          <p className="text-xs text-[var(--color-text-muted)]">{selectedImage.file ? t('pendingUpload') : t('fromGallery')}</p>
        ) : null}
        <ImageCropPicker preset="article" variant="ghost" label={t('uploadVariantImage')} onPick={onUploadImage} disabled={disabled} />
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={draft.isActive} disabled={disabled} onChange={(e) => onChange({ isActive: e.target.checked })} />
          {t('isActive')}
        </label>
        <Button type="button" variant="ghost" disabled={disabled} onClick={onRemove}>
          {t('deleteVariant')}
        </Button>
      </div>
    </div>
  )
}

import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { ImageCropPicker } from './ImageCropPicker'
import { comboLabel, type GalleryItem, type NamedOption, type VariantDraft } from './articleFormTypes'

/** Compact collapsible variant row matching ArticleFormModern. */
export function VariantEditor({
  draft,
  fabricMaterials,
  fabrics,
  colors,
  gallery,
  onChange,
  onMakeDefault,
  onRemove,
  onUploadImage,
  onDeleteImage,
  onCustomSkuBlur,
  skuError,
  disabled,
  radioName = 'default-variant',
}: {
  draft: VariantDraft
  index?: number
  fabricMaterials: NamedOption[]
  fabrics: NamedOption[]
  colors: NamedOption[]
  gallery: GalleryItem[]
  onChange: (patch: Partial<VariantDraft>) => void
  onMakeDefault: () => void
  onRemove: () => void
  onUploadImage: (file: File) => void
  onDeleteImage?: (imageKey: string) => void
  onCustomSkuBlur: () => void
  skuError?: string | null
  disabled?: boolean
  radioName?: string
}) {
  const { t } = useTranslation('admin')
  const id = useId()
  const [open, setOpen] = useState(false)
  const comboText = useMemo(
    () => comboLabel(draft, fabricMaterials, fabrics, colors),
    [draft, fabricMaterials, fabrics, colors],
  )
  const title = draft.name.trim() || comboText || t('variantUntitled')
  const subtitle = draft.isDefault ? t('defaultVariant') : draft.name.trim() ? comboText || '\u00A0' : '\u00A0'
  const skuLabel = draft.customSku.trim() || draft.sku || t('autoSku')
  const priceLabel = draft.customPrice.trim() ? `${draft.customPrice} MKD` : t('defaultPrice')
  const linked = gallery.find((g) => draft.imageKeys.includes(g.key))

  function setDims(patch: Partial<Pick<VariantDraft, 'customWidth' | 'customHeight' | 'customDepth'>>) {
    const next = {
      customWidth: patch.customWidth ?? draft.customWidth,
      customHeight: patch.customHeight ?? draft.customHeight,
      customDepth: patch.customDepth ?? draft.customDepth,
    }
    const any = Boolean(next.customWidth.trim() || next.customHeight.trim() || next.customDepth.trim())
    onChange({ ...next, showCustomDims: any })
  }

  return (
    <div className={clsx('af-v', !draft.isActive && 'off')}>
      <div
        className="af-vh"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen((o) => !o)
          }
        }}
      >
        <input
          type="radio"
          className="af-check"
          name={radioName}
          checked={draft.isDefault}
          disabled={disabled}
          title={t('defaultVariant')}
          aria-label={t('defaultVariant')}
          onChange={() => onMakeDefault()}
          onClick={(e) => e.stopPropagation()}
        />
        <div className="af-t">
          <b>{title}</b>
          <small>{subtitle}</small>
        </div>
        <span className="af-m">{skuLabel}</span>
        <span className="af-m">{priceLabel}</span>
        <label className="af-sw" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            role="switch"
            checked={draft.isActive}
            disabled={disabled}
            aria-label={t('isActive')}
            onChange={(e) => onChange({ isActive: e.target.checked })}
          />
          <i />
        </label>
        <span className={clsx('af-ch2', open && 'open')} aria-hidden="true">
          ⌄
        </span>
      </div>

      {open ? (
        <div className="af-vb">
          <div className="af-g2 af-f">
            <div>
              <label className="af-l" htmlFor={`${id}-name`}>
                {t('variantName')}
              </label>
              <input
                id={`${id}-name`}
                className="af-inp"
                placeholder={t('variantNamePlaceholder')}
                value={draft.name}
                disabled={disabled}
                onChange={(e) => onChange({ name: e.target.value })}
              />
            </div>
            <div>
              <label className="af-l" htmlFor={`${id}-sku`}>
                {t('customSku')}
              </label>
              <input
                id={`${id}-sku`}
                className="af-inp"
                placeholder={t('skuPlaceholder')}
                value={draft.customSku}
                disabled={disabled}
                aria-invalid={skuError ? true : undefined}
                onChange={(e) => onChange({ customSku: e.target.value })}
                onBlur={onCustomSkuBlur}
              />
              <div className="af-hint">{skuError ?? t('customSkuHint')}</div>
            </div>
          </div>

          <div className="af-g4" style={{ marginBottom: 14 }}>
            <div className="af-unit">
              <label className="af-l" htmlFor={`${id}-price`}>
                {t('customPrice')}
              </label>
              <input
                id={`${id}-price`}
                className="af-inp"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                placeholder={t('inheritDefault')}
                value={draft.customPrice}
                disabled={disabled}
                onChange={(e) =>
                  onChange({
                    customPrice: e.target.value,
                    showCustomPrice: e.target.value.trim() !== '',
                  })
                }
              />
              <span className="af-unit-suffix">MKD</span>
            </div>
            {(
              [
                ['customWidth', t('width')],
                ['customHeight', t('height')],
                ['customDepth', t('depth')],
              ] as const
            ).map(([key, label]) => (
              <div className="af-unit" key={key}>
                <label className="af-l" htmlFor={`${id}-${key}`}>
                  {label}
                </label>
                <input
                  id={`${id}-${key}`}
                  className="af-inp"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  placeholder={t('inheritDefault')}
                  value={draft[key]}
                  disabled={disabled}
                  onChange={(e) => setDims({ [key]: e.target.value })}
                />
                <span className="af-unit-suffix">cm</span>
              </div>
            ))}
          </div>

          <div className="af-tg af-vimg-row">
            {linked?.url ? (
              <div className="af-img af-vimg">
                <img src={linked.url} alt={t('variantImage')} />
                {onDeleteImage ? (
                  <button
                    type="button"
                    className="af-img-x"
                    disabled={disabled}
                    aria-label={t('removeVariantImage')}
                    onClick={() => onDeleteImage(linked.key)}
                  >
                    ×
                  </button>
                ) : null}
              </div>
            ) : null}
            <ImageCropPicker
              preset="article"
              label={linked ? t('replaceVariantImage') : t('uploadVariantImage')}
              onPick={onUploadImage}
              disabled={disabled}
            />
            {!linked ? (
              <span className="af-hint" style={{ margin: 0 }}>
                {t('variantImageEmpty')}
              </span>
            ) : null}
            <span style={{ flex: 1 }} />
            <button type="button" className="af-btn t r" disabled={disabled} onClick={onRemove}>
              {t('deleteVariant')}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import type { GalleryItem } from './articleFormTypes'
import { ImageCropPicker } from './ImageCropPicker'

/**
 * The article's images, picked before saving: each one is cropped to 1200x800 (3:2) and shown in
 * a 3:2 preview frame. Local files are uploaded when the article is saved.
 */
export function ArticleGalleryField({
  items,
  onAdd,
  onRemove,
  disabled,
}: {
  items: GalleryItem[]
  onAdd: (file: File) => void
  onRemove: (key: string) => void
  disabled?: boolean
}) {
  const { t } = useTranslation('admin')

  return (
    <fieldset className="space-y-3">
      <legend className="font-medium">{t('gallery')}</legend>
      <p className="text-sm text-[var(--color-text-muted)]">{t('galleryHint')}</p>
      {items.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item, i) => (
            <li key={item.key} className="space-y-1">
              <div className="aspect-[3/2] overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)]">
                {item.url ? <img src={item.url} alt={t('galleryImageAlt', { n: i + 1 })} className="h-full w-full object-cover" /> : null}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--color-text-muted)]">{item.file ? t('pendingUpload') : `#${i + 1}`}</span>
                <Button type="button" variant="ghost" disabled={disabled} onClick={() => onRemove(item.key)} aria-label={t('removeGalleryImage', { n: i + 1 })}>
                  {t('delete')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)]">{t('galleryEmpty')}</p>
      )}
      <ImageCropPicker preset="article" label={t('addImage')} onPick={onAdd} disabled={disabled} />
    </fieldset>
  )
}

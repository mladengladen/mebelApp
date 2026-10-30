import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageCropEditor } from '../../../components/ui/ImageCropEditor'
import type { GalleryItem } from './articleFormTypes'

const ACCEPT = 'image/jpeg,image/png,image/webp'
const MAX_SOURCE_BYTES = 25 * 1024 * 1024

/**
 * Article gallery: cover-first tiles, click-to-promote, hover delete, dashed add tile with 3:2 crop.
 */
export function ArticleGalleryField({
  items,
  onAdd,
  onRemove,
  onSetCover,
  disabled,
}: {
  items: GalleryItem[]
  onAdd: (file: File) => void
  onRemove: (key: string) => void
  onSetCover: (key: string) => void
  disabled?: boolean
}) {
  const { t } = useTranslation('admin')
  const inputRef = useRef<HTMLInputElement>(null)
  const [source, setSource] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)

  function onFile(file: File | undefined) {
    setError(null)
    if (!file) return
    if (!ACCEPT.split(',').includes(file.type)) {
      setError(t('errors.InvalidImage'))
      return
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setError(t('errors.ImageTooLarge'))
      return
    }
    setSource(file)
  }

  return (
    <section className="af-card">
      <div className="af-ct">
        <div>
          <h2>{t('gallery')}</h2>
          <p>{t('galleryHintShort')}</p>
        </div>
      </div>
      <div className="af-imgs">
        {items.map((item, i) => (
          <div
            key={item.key}
            className="af-img"
            role="button"
            tabIndex={0}
            title={t('setAsCover')}
            onClick={() => {
              if (!disabled && i !== 0) onSetCover(item.key)
            }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !disabled && i !== 0) {
                e.preventDefault()
                onSetCover(item.key)
              }
            }}
          >
            {item.url ? <img src={item.url} alt={t('galleryImageAlt', { n: i + 1 })} /> : null}
            {i === 0 ? <span className="af-cv">{t('galleryCover')}</span> : null}
            <button
              type="button"
              className="af-img-x"
              disabled={disabled}
              aria-label={t('removeGalleryImage', { n: i + 1 })}
              onClick={(e) => {
                e.stopPropagation()
                onRemove(item.key)
              }}
            >
              ×
            </button>
          </div>
        ))}
        <button type="button" className="af-drop" disabled={disabled} onClick={() => inputRef.current?.click()}>
          <div>
            <b>+</b>
            {t('addImages')}
          </div>
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          onFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {error ? (
        <p role="alert" className="af-err">
          {error}
        </p>
      ) : null}
      <ImageCropEditor
        file={source}
        preset="article"
        onCancel={() => setSource(null)}
        onConfirm={(cropped) => {
          setSource(null)
          onAdd(cropped)
        }}
      />
    </section>
  )
}

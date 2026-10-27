import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/Button'
import { ImageCropEditor } from '../../../components/ui/ImageCropEditor'
import type { ImageCropPresetName } from '../../../constants/images'

const ACCEPT = 'image/jpeg,image/png,image/webp'
const MAX_SOURCE_BYTES = 25 * 1024 * 1024

/**
 * "Choose image" button: opens the file dialog, then the crop editor for the preset, and hands
 * the cropped file (exact preset size) to `onPick`. Nothing is uploaded here.
 */
export function ImageCropPicker({
  preset,
  label,
  onPick,
  disabled,
  variant = 'secondary',
}: {
  preset: ImageCropPresetName
  label: string
  onPick: (file: File) => void
  disabled?: boolean
  variant?: 'secondary' | 'ghost'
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
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          onFile(e.target.files?.[0])
          // Lets the same file be picked again after cancelling.
          e.target.value = ''
        }}
      />
      <Button type="button" variant={variant} disabled={disabled} onClick={() => inputRef.current?.click()}>
        {label}
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}
      <ImageCropEditor
        file={source}
        preset={preset}
        onCancel={() => setSource(null)}
        onConfirm={(cropped) => {
          setSource(null)
          onPick(cropped)
        }}
      />
    </div>
  )
}

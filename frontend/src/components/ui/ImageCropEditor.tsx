import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { IMAGE_CROP_PRESETS, type ImageCropPresetName } from '../../constants/images'
import { Button } from './Button'
import { Icon } from './Icon'
import { Modal } from './Modal'

const MIN_ZOOM = 0.5
const MAX_ZOOM = 4
const ZOOM_STEP = 0.1
const NUDGE_PX = 12
/** The preview canvas is drawn at this fraction of the export size. */
const PREVIEW_SCALE = 0.5

type Offset = { x: number; y: number }

type Frame = { width: number; height: number }

/** Where the image goes in a frame: it covers the frame at zoom 1; zoom below 1 shows the fill color. */
function layout(img: HTMLImageElement, frame: Frame, zoom: number, offset: Offset) {
  const cover = Math.max(frame.width / img.naturalWidth, frame.height / img.naturalHeight)
  const scale = cover * zoom
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  const limitX = Math.abs(w - frame.width) / 2
  const limitY = Math.abs(h - frame.height) / 2
  const x = Math.min(limitX, Math.max(-limitX, offset.x))
  const y = Math.min(limitY, Math.max(-limitY, offset.y))
  return { dx: frame.width / 2 - w / 2 + x, dy: frame.height / 2 - h / 2 + y, w, h, offset: { x, y } }
}

function paint(ctx: CanvasRenderingContext2D, img: HTMLImageElement, frame: Frame, zoom: number, offset: Offset, fill: string, k: number) {
  const { dx, dy, w, h } = layout(img, frame, zoom, offset)
  ctx.save()
  ctx.scale(k, k)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, frame.width, frame.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, dx, dy, w, h)
  ctx.restore()
}

function CropBody({
  file,
  preset,
  onCancel,
  onConfirm,
}: {
  file: File
  preset: ImageCropPresetName
  onCancel: () => void
  onConfirm: (file: File) => void
}) {
  const { t } = useTranslation('common')
  const frame: Frame = IMAGE_CROP_PRESETS[preset]
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 })
  const [fill, setFill] = useState('#ffffff')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    // Read as a data URL so React Strict Mode (mount → cleanup → remount) cannot revoke a
    // blob URL out from under the Image, which left `failed` stuck true and hid the canvas.
    let cancelled = false
    setImg(null)
    setFailed(false)
    const reader = new FileReader()
    reader.onload = () => {
      if (cancelled) return
      const el = new Image()
      el.onload = () => {
        if (cancelled) return
        setFailed(false)
        setImg(el)
      }
      el.onerror = () => {
        if (!cancelled) setFailed(true)
      }
      el.src = String(reader.result)
    }
    reader.onerror = () => {
      if (!cancelled) setFailed(true)
    }
    reader.readAsDataURL(file)
    return () => {
      cancelled = true
    }
  }, [file])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !img) return
    paint(ctx, img, frame, zoom, offset, fill, PREVIEW_SCALE)
  }, [img, frame, zoom, offset, fill])

  const clampedZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * 100) / 100))

  function pan(dxOut: number, dyOut: number) {
    if (!img) return
    const current = layout(img, frame, zoom, offset).offset
    setOffset(layout(img, frame, zoom, { x: current.x + dxOut, y: current.y + dyOut }).offset)
  }

  function onPointerDown(e: PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY }
  }

  function onPointerMove(e: PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = frame.width / rect.width
    pan((e.clientX - drag.current.x) * ratio, (e.clientY - drag.current.y) * ratio)
    drag.current = { x: e.clientX, y: e.clientY }
  }

  function onKeyDown(e: KeyboardEvent) {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-NUDGE_PX, 0],
      ArrowRight: [NUDGE_PX, 0],
      ArrowUp: [0, -NUDGE_PX],
      ArrowDown: [0, NUDGE_PX],
    }
    const move = moves[e.key]
    if (move) {
      e.preventDefault()
      pan(move[0], move[1])
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault()
      setZoom((z) => clampedZoom(z + ZOOM_STEP))
    } else if (e.key === '-') {
      e.preventDefault()
      setZoom((z) => clampedZoom(z - ZOOM_STEP))
    }
  }

  function apply() {
    if (!img) return
    setExporting(true)
    // The export is always drawn at the exact output size, whatever the preview size is.
    const out = document.createElement('canvas')
    out.width = frame.width
    out.height = frame.height
    const ctx = out.getContext('2d')
    if (!ctx) {
      setExporting(false)
      return
    }
    paint(ctx, img, frame, zoom, offset, fill, 1)
    out.toBlob(
      (blob) => {
        setExporting(false)
        if (!blob) return
        const ext = blob.type === 'image/webp' ? 'webp' : 'png'
        const base = file.name.replace(/\.[^.]+$/, '') || 'image'
        onConfirm(new File([blob], `${base}-${frame.width}x${frame.height}.${ext}`, { type: blob.type }))
      },
      'image/webp',
      0.92,
    )
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-[var(--color-text-muted)]">
        {t('cropHint', { width: frame.width, height: frame.height })}
      </p>

      {failed ? (
        <p role="alert" className="text-sm text-[var(--color-danger)]">
          {t('cropLoadFailed')}
        </p>
      ) : (
        <div
          className="mx-auto w-full overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)]"
          style={{ aspectRatio: `${frame.width} / ${frame.height}`, maxWidth: preset === 'promo' ? '100%' : '36rem' }}
        >
          <canvas
            ref={canvasRef}
            width={Math.round(frame.width * PREVIEW_SCALE)}
            height={Math.round(frame.height * PREVIEW_SCALE)}
            tabIndex={0}
            role="img"
            aria-label={t('cropCanvasLabel')}
            className="block h-full w-full cursor-grab touch-none active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={onKeyDown}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-2" role="group" aria-label={t('cropZoom')}>
          <button
            type="button"
            aria-label={t('cropZoomOut')}
            disabled={!img || zoom <= MIN_ZOOM}
            onClick={() => setZoom((z) => clampedZoom(z - ZOOM_STEP))}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] hover:bg-[var(--color-surface)] disabled:opacity-40"
          >
            <Icon name="minus" size={16} />
          </button>
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            disabled={!img}
            aria-label={t('cropZoom')}
            aria-valuetext={`${Math.round(zoom * 100)}%`}
            onChange={(e) => setZoom(clampedZoom(Number(e.target.value)))}
            className="h-11 min-w-0 flex-1 accent-[var(--color-primary)]"
          />
          <button
            type="button"
            aria-label={t('cropZoomIn')}
            disabled={!img || zoom >= MAX_ZOOM}
            onClick={() => setZoom((z) => clampedZoom(z + ZOOM_STEP))}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] hover:bg-[var(--color-surface)] disabled:opacity-40"
          >
            <Icon name="plus" size={16} />
          </button>
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <span>{t('cropFill')}</span>
          <input
            type="color"
            value={fill}
            onChange={(e) => setFill(e.target.value)}
            aria-label={t('cropFill')}
            className="size-11 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-transparent p-1"
          />
        </label>
      </div>
      <p className="text-xs text-[var(--color-text-muted)]">{t('cropFillHint')}</p>

      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setZoom(1)
            setOffset({ x: 0, y: 0 })
          }}
        >
          {t('cropReset')}
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onCancel}>
            {t('cancel')}
          </Button>
          <Button type="button" disabled={!img || exporting} onClick={apply}>
            {t('cropApply')}
          </Button>
        </div>
      </div>
    </div>
  )
}

/**
 * Crop modal with a fixed frame (article 3:2, promo 3:1): drag to pan, zoom in / out, and a
 * fill color for the letterbox when zoomed out. Applying exports the image at the exact pixel
 * size of the preset (article 1200x800, promo 1800x600).
 */
export function ImageCropEditor({
  file,
  preset,
  onCancel,
  onConfirm,
}: {
  /** The picked image; the editor is open while this is set. */
  file: File | null
  preset: ImageCropPresetName
  onCancel: () => void
  onConfirm: (file: File) => void
}) {
  const { t } = useTranslation('common')
  return (
    <Modal open={file != null} title={t('cropTitle')} onClose={onCancel} size="lg">
      {file ? <CropBody key={`${file.name}-${file.size}-${file.lastModified}`} file={file} preset={preset} onCancel={onCancel} onConfirm={onConfirm} /> : null}
    </Modal>
  )
}

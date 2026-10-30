import { useTranslation } from 'react-i18next'
import { Button } from '../../../../components/ui/Button'
import { Input } from '../../../../components/ui/Input'
import { Switch } from '../../../../components/ui/Switch'
import { ImageCropPicker } from '../ImageCropPicker'

export function PromotionScheduleCard({
  isLimited,
  startDate,
  endDate,
  showAsBanner,
  bannerUrl,
  pendingBannerUrl,
  saving,
  onLimitedChange,
  onStartChange,
  onEndChange,
  onBannerChange,
  onBannerPick,
  onDiscardBanner,
}: {
  isLimited: boolean
  startDate: string
  endDate: string
  showAsBanner: boolean
  bannerUrl: string | null
  pendingBannerUrl: string | null
  saving: boolean
  onLimitedChange: (v: boolean) => void
  onStartChange: (v: string) => void
  onEndChange: (v: string) => void
  onBannerChange: (v: boolean) => void
  onBannerPick: (file: File) => void
  onDiscardBanner: () => void
}) {
  const { t } = useTranslation('admin')
  const preview = pendingBannerUrl ?? bannerUrl

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-5 pb-3 pt-5 shadow-sm sm:px-6 sm:pt-6">
      <Switch
        label={t('isLimited')}
        description={t('isLimitedHint')}
        checked={isLimited}
        onChange={(e) => onLimitedChange(e.target.checked)}
      />
      {isLimited ? (
        <div className="grid gap-3.5 pb-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm">
            <span className="text-xs font-medium text-[var(--color-text-muted)]">{t('startDate')}</span>
            <Input type="datetime-local" value={startDate} onChange={(e) => onStartChange(e.target.value)} />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-xs font-medium text-[var(--color-text-muted)]">{t('endDate')}</span>
            <Input type="datetime-local" value={endDate} onChange={(e) => onEndChange(e.target.value)} />
          </label>
        </div>
      ) : null}

      <Switch
        label={t('showAsBanner')}
        description={t('showAsBannerHint')}
        checked={showAsBanner}
        onChange={(e) => onBannerChange(e.target.checked)}
      />
      {showAsBanner ? (
        <div className="space-y-3 border-t border-[var(--color-border)] pb-3 pt-3">
          {preview ? (
            <div className="aspect-[3/1] overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]">
              <img src={preview} alt={t('bannerPreviewAlt')} className="h-full w-full object-cover" />
            </div>
          ) : null}
          {pendingBannerUrl ? <p className="text-xs text-[var(--color-text-muted)]">{t('pendingUpload')}</p> : null}
          <div className="flex flex-wrap gap-2">
            <ImageCropPicker
              preset="promo"
              label={preview ? t('replaceBanner') : t('chooseBanner')}
              onPick={onBannerPick}
              disabled={saving}
            />
            {pendingBannerUrl ? (
              <Button type="button" variant="ghost" onClick={onDiscardBanner}>
                {t('discardPendingImage')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}

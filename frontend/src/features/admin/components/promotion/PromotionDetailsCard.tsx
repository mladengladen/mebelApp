import { useTranslation } from 'react-i18next'
import { BilingualField } from '../../../../components/ui/BilingualField'
import { SegmentedControl } from '../../../../components/ui/SegmentedControl'

export function PromotionDetailsCard({
  name,
  nameEn,
  status,
  nameError,
  translating,
  translateNote,
  onNameMkChange,
  onNameEnChange,
  onNameMkBlur,
  onStatusChange,
}: {
  name: string
  nameEn: string
  status: number
  nameError: string | null
  translating: boolean
  translateNote: string | null
  onNameMkChange: (v: string) => void
  onNameEnChange: (v: string) => void
  onNameMkBlur: () => void
  onStatusChange: (status: number) => void
}) {
  const { t } = useTranslation('admin')

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="text-[0.9375rem] font-semibold">{t('promotionDetails')}</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <BilingualField
          label={t('name')}
          required
          mk={name}
          en={nameEn}
          error={nameError}
          onMkChange={onNameMkChange}
          onEnChange={onNameEnChange}
          onMkBlur={onNameMkBlur}
          placeholder={t('promotionNamePlaceholder')}
        />
        <div>
          <p className="mb-2 text-xs font-medium tracking-wide text-[var(--color-text-muted)]">{t('promoStatus')}</p>
          <SegmentedControl
            label={t('promoStatus')}
            value={status === 2 ? 2 : status === 3 ? 3 : 1}
            onChange={onStatusChange}
            stretch
            options={[
              { value: 1, label: t('statusDraft') },
              { value: 2, label: t('statusActive') },
              { value: 3, label: t('statusInactive') },
            ]}
          />
        </div>
      </div>
      {translating ? <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('translating')}</p> : null}
      {translateNote ? <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('translateUnavailable')}</p> : null}
    </section>
  )
}

import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('common')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[var(--z-drawer)]" role="dialog" aria-modal="true" aria-label={t('cart')}>
      <button type="button" className="absolute inset-0 bg-[var(--color-overlay)]" aria-label={t('close')} onClick={onClose} />
      <aside className="animate-drawer-in absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-[var(--color-bg-elevated)] shadow-[var(--shadow-md)]">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
          <h2 className="text-lg font-semibold">{t('cart')}</h2>
          <Button variant="ghost" type="button" onClick={onClose}>
            {t('close')}
          </Button>
        </div>
        <div className="flex-1 overflow-auto px-4">
          <EmptyState title={t('cartEmpty')} description={t('cartEmptyHint')} />
        </div>
        <div className="sticky bottom-0 border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
          <div className="mb-3 flex justify-between text-sm">
            <span>{t('total')}</span>
            <span className="font-semibold tabular-nums">0 MKD</span>
          </div>
          <Button type="button" className="w-full" disabled>
            {t('order')}
          </Button>
        </div>
      </aside>
    </div>
  )
}

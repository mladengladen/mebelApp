import { clsx } from 'clsx'
import { Icon } from './Icon'

export type ToastMessage = { kind: 'success' | 'error'; text: string }

/** Short confirmation pinned to the bottom of the screen, so it is seen wherever the form was. */
export function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-[var(--z-modal)] flex justify-center px-4">
      {toast ? (
        <p
          className={clsx(
            'animate-fade-up flex items-center gap-3 rounded-[var(--radius-full)] px-5 py-3 text-sm shadow-[var(--shadow-md)]',
            toast.kind === 'success'
              ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
              : 'bg-[var(--color-danger)] text-[var(--color-primary-contrast)]',
          )}
        >
          <Icon name={toast.kind === 'success' ? 'check' : 'close'} size={16} />
          {toast.text}
        </p>
      ) : null}
    </div>
  )
}

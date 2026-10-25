import type { ReactNode } from 'react'

/** Numbered checkout step: "01 Delivery", "02 Contact", ... */
export function CheckoutSection({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="border-t border-[var(--color-border)] pt-8" aria-labelledby={`checkout-step-${step}`}>
      <h2 id={`checkout-step-${step}`} className="mb-6 flex items-baseline gap-4 text-[1.75rem] leading-tight">
        <span className="eyebrow tabular-nums text-[var(--color-text-muted)]">{String(step).padStart(2, '0')}</span>
        {title}
      </h2>
      {children}
    </section>
  )
}

import type { ReactNode } from 'react'

/** Small labelled block in the order sidebar (delivery, contact, payment). */
export function OrderInfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-6">
      <h2 className="eyebrow mb-3 text-[var(--color-text-muted)]">{title}</h2>
      <div className="space-y-1 text-sm text-[var(--color-text-soft)]">{children}</div>
    </section>
  )
}

import type { ReactNode } from 'react'

/** A titled block on the profile page; `id` is the anchor the side navigation links to. */
export function ProfileSection({ id, title, lead, children }: { id: string; title: string; lead?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-[calc(var(--header-h)+2rem)] border-t border-[var(--color-border)] pt-10">
      <div className="mb-8 max-w-xl space-y-2">
        <h2 id={`${id}-title`} className="text-[1.75rem] leading-tight">
          {title}
        </h2>
        {lead ? <p className="text-sm leading-relaxed text-[var(--color-text-soft)]">{lead}</p> : null}
      </div>
      {children}
    </section>
  )
}

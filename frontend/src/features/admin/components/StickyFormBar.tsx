import type { ReactNode } from 'react'
import './catalogFormShell.css'

/** Sticky bottom bar for catalog create/edit forms (cancel / save). */
export function StickyFormBar({
  summary,
  actions,
}: {
  summary?: ReactNode
  actions: ReactNode
}) {
  return (
    <div className="catalog-form-bar">
      <div className="catalog-form-bar__inner">
        <div className="catalog-form-bar__summary">{summary}</div>
        <div className="catalog-form-bar__actions">{actions}</div>
      </div>
    </div>
  )
}

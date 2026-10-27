import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { clsx } from 'clsx'
import { Icon } from './Icon'

function move<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

const stepButton =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] disabled:opacity-30'

/**
 * A list that can be re-ordered by dragging (pointer) or with the up / down buttons (keyboard,
 * touch). It only reports the new order; the caller decides when to save it.
 */
export function SortableList<T>({
  items,
  getKey,
  renderItem,
  onReorder,
  label,
  disabled = false,
  className,
}: {
  items: T[]
  getKey: (item: T) => string | number
  renderItem: (item: T, index: number) => ReactNode
  onReorder: (items: T[]) => void
  label: string
  disabled?: boolean
  className?: string
}) {
  const { t } = useTranslation('common')
  const [dragKey, setDragKey] = useState<string | number | null>(null)
  const [overKey, setOverKey] = useState<string | number | null>(null)

  function drop() {
    if (dragKey != null && overKey != null) {
      const from = items.findIndex((i) => getKey(i) === dragKey)
      const to = items.findIndex((i) => getKey(i) === overKey)
      const next = move(items, from, to)
      if (next !== items) onReorder(next)
    }
    setDragKey(null)
    setOverKey(null)
  }

  return (
    <ul aria-label={label} className={clsx('divide-y divide-[var(--color-border)]', className)}>
      {items.map((item, index) => {
        const key = getKey(item)
        return (
          <li
            key={key}
            draggable={!disabled}
            onDragStart={(e) => {
              // Lists can be nested (subcategories): only the innermost list handles the drag.
              e.stopPropagation()
              setDragKey(key)
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', String(key))
            }}
            onDragOver={(e) => {
              if (dragKey == null) return
              e.preventDefault()
              e.stopPropagation()
              setOverKey(key)
            }}
            onDrop={(e) => {
              if (dragKey == null) return
              e.preventDefault()
              e.stopPropagation()
              drop()
            }}
            onDragEnd={() => {
              setDragKey(null)
              setOverKey(null)
            }}
            className={clsx(
              'flex items-start gap-1 bg-[var(--color-bg-elevated)]',
              dragKey === key && 'opacity-40',
              overKey === key && dragKey !== key && 'shadow-[inset_0_2px_0_0_var(--color-accent)]',
            )}
          >
            <span
              aria-hidden="true"
              title={t('dragToReorder')}
              className={clsx(
                'inline-flex size-11 shrink-0 items-center justify-center text-[var(--color-text-muted)]',
                disabled ? 'opacity-30' : 'cursor-grab',
              )}
            >
              <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
                <circle cx="5" cy="3" r="1.2" />
                <circle cx="11" cy="3" r="1.2" />
                <circle cx="5" cy="8" r="1.2" />
                <circle cx="11" cy="8" r="1.2" />
                <circle cx="5" cy="13" r="1.2" />
                <circle cx="11" cy="13" r="1.2" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">{renderItem(item, index)}</div>
            <button
              type="button"
              className={stepButton}
              disabled={disabled || index === 0}
              aria-label={t('moveUp')}
              onClick={() => onReorder(move(items, index, index - 1))}
            >
              <Icon name="chevronDown" size={16} className="rotate-180" />
            </button>
            <button
              type="button"
              className={stepButton}
              disabled={disabled || index === items.length - 1}
              aria-label={t('moveDown')}
              onClick={() => onReorder(move(items, index, index + 1))}
            >
              <Icon name="chevronDown" size={16} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

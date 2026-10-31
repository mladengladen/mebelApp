import { useState, type DragEvent, type ReactNode } from 'react'
import './CategoriesTable.css'

export type CategoriesTableItem = {
  id: number
  nameMk: string
  nameEn?: string | null
  slug: string
  articlesCount?: number
  active: boolean
  children?: CategoriesTableItem[]
}

export type CategoriesTableLabels = {
  name: string
  slug: string
  subcategories: string
  articles: string
  status: string
  active: string
  inactive: string
  edit: string
  delete: string
  moveUp: string
  moveDown: string
  collapse: string
  expand: string
}

const DEFAULT_LABELS: CategoriesTableLabels = {
  name: 'Name',
  slug: 'Slug',
  subcategories: 'Subcategories',
  articles: 'Articles',
  status: 'Status',
  active: 'Active',
  inactive: 'Inactive',
  edit: 'Edit',
  delete: 'Delete',
  moveUp: 'Move up',
  moveDown: 'Move down',
  collapse: 'Collapse',
  expand: 'Expand',
}

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const UpIcon = () => (
  <Svg>
    <path d="M4 10l4-4 4 4" />
  </Svg>
)
const DownIcon = () => (
  <Svg>
    <path d="M4 6l4 4 4-4" />
  </Svg>
)
const EditIcon = () => (
  <Svg>
    <path d="M10.5 2.5l3 3L5 14H2v-3z" />
  </Svg>
)
const TrashIcon = () => (
  <Svg>
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
  </Svg>
)
const GripIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
    {[2.5, 7, 11.5].flatMap((y) => [4, 10].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" />))}
  </svg>
)

function Count({ value, label }: { value: number; label: string }) {
  return (
    <span className={`cat-chip${value === 0 ? ' is-zero' : ''}`} data-label={label}>
      {value}
    </span>
  )
}

function CategoryRow({
  item,
  parentId,
  isFirst,
  isLast,
  isChild,
  expanded,
  onToggle,
  onMove,
  onEdit,
  onDelete,
  labels,
  getDragHandleProps,
  dragDisabled,
}: {
  item: CategoriesTableItem
  parentId?: number
  isFirst: boolean
  isLast: boolean
  isChild?: boolean
  expanded?: boolean
  onToggle?: (id: number) => void
  onMove?: (id: number, direction: 'up' | 'down', parentId?: number) => void
  onEdit?: (item: CategoriesTableItem) => void
  onDelete?: (item: CategoriesTableItem) => void
  labels: CategoriesTableLabels
  getDragHandleProps?: (
    item: CategoriesTableItem,
    parentId?: number,
  ) => Record<string, unknown> | undefined
  dragDisabled?: boolean
}) {
  const subs = item.children?.length ?? 0
  const title = item.nameEn ? `${item.nameMk} / ${item.nameEn}` : item.nameMk
  const handleProps = dragDisabled ? {} : (getDragHandleProps?.(item, parentId) ?? {})

  return (
    <div className={`cat-row${isChild ? ' is-child' : ''}`}>
      <span className="cat-grip" {...handleProps}>
        <GripIcon />
      </span>

      <div className="cat-name">
        {isChild ? (
          <span className="cat-elbow" aria-hidden="true" />
        ) : subs > 0 ? (
          <button
            type="button"
            className={`cat-ib cat-chev${expanded ? ' is-open' : ''}`}
            aria-expanded={expanded}
            aria-label={`${expanded ? labels.collapse : labels.expand} ${title}`}
            onClick={() => onToggle?.(item.id)}
          >
            <DownIcon />
          </button>
        ) : (
          <span className="cat-chev-spacer" />
        )}
        <div className="cat-titles">
          <span className="cat-n1">{item.nameMk}</span>
          {item.nameEn ? <span className="cat-n2">{item.nameEn}</span> : null}
        </div>
      </div>

      <div className="cat-meta">
        <code className="cat-slug">{item.slug}</code>
        <Count value={subs} label={labels.subcategories} />
        <Count value={item.articlesCount ?? 0} label={labels.articles} />
      </div>

      <span className={`cat-pill${item.active ? '' : ' is-off'}`}>
        <i />
        {item.active ? labels.active : labels.inactive}
      </span>

      <div className="cat-actions">
        <button
          type="button"
          className="cat-ib"
          disabled={isFirst || dragDisabled}
          aria-label={`${labels.moveUp}: ${title}`}
          onClick={() => onMove?.(item.id, 'up', parentId)}
        >
          <UpIcon />
        </button>
        <button
          type="button"
          className="cat-ib"
          disabled={isLast || dragDisabled}
          aria-label={`${labels.moveDown}: ${title}`}
          onClick={() => onMove?.(item.id, 'down', parentId)}
        >
          <DownIcon />
        </button>
        <span className="cat-sep" />
        <button
          type="button"
          className="cat-ib"
          aria-label={`${labels.edit}: ${title}`}
          onClick={() => onEdit?.(item)}
        >
          <EditIcon />
        </button>
        <button
          type="button"
          className="cat-ib is-danger"
          aria-label={`${labels.delete}: ${title}`}
          onClick={() => onDelete?.(item)}
        >
          <TrashIcon />
        </button>
      </div>
    </div>
  )
}

export function CategoriesTable({
  categories = [],
  onMove,
  onEdit,
  onDelete,
  getDragHandleProps,
  labels: labelOverrides,
  dragDisabled = false,
}: {
  categories?: CategoriesTableItem[]
  onMove?: (id: number, direction: 'up' | 'down', parentId?: number) => void
  onEdit?: (item: CategoriesTableItem) => void
  onDelete?: (item: CategoriesTableItem) => void
  getDragHandleProps?: (
    item: CategoriesTableItem,
    parentId?: number,
  ) => Record<string, unknown> | undefined
  labels?: Partial<CategoriesTableLabels>
  dragDisabled?: boolean
}) {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides }
  const [collapsed, setCollapsed] = useState(() => new Set<number>())
  const toggle = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="cat-table">
      <div className="cat-cols" aria-hidden="true">
        <span />
        <span>{labels.name}</span>
        <span>{labels.slug}</span>
        <span>{labels.subcategories}</span>
        <span>{labels.articles}</span>
        <span>{labels.status}</span>
        <span />
      </div>

      {categories.map((cat, i) => {
        const expanded = !collapsed.has(cat.id)
        const kids = cat.children ?? []
        return (
          <section className="cat-card" key={cat.id}>
            <CategoryRow
              item={cat}
              isFirst={i === 0}
              isLast={i === categories.length - 1}
              expanded={expanded}
              onToggle={toggle}
              onMove={onMove}
              onEdit={onEdit}
              onDelete={onDelete}
              labels={labels}
              getDragHandleProps={getDragHandleProps}
              dragDisabled={dragDisabled}
            />
            {expanded
              ? kids.map((child, j) => (
                  <CategoryRow
                    key={child.id}
                    item={child}
                    parentId={cat.id}
                    isChild
                    isFirst={j === 0}
                    isLast={j === kids.length - 1}
                    onMove={onMove}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    labels={labels}
                    getDragHandleProps={getDragHandleProps}
                    dragDisabled={dragDisabled}
                  />
                ))
              : null}
          </section>
        )
      })}
    </div>
  )
}

/** Build HTML5 drag-handle props for CategoriesTable grips (same sibling-list model as SortableList). */
export function buildCategoryDragHandleProps(options: {
  disabled?: boolean
  dragId: number | null
  overId: number | null
  setDragId: (id: number | null) => void
  setOverId: (id: number | null) => void
  onDropReorder: (dragId: number, overId: number, parentId?: number) => void
  parentId?: number
  itemId: number
}): Record<string, unknown> {
  const { disabled, dragId, overId, setDragId, setOverId, onDropReorder, parentId, itemId } = options
  if (disabled) return {}

  return {
    draggable: true,
    onDragStart: (e: DragEvent) => {
      e.stopPropagation()
      setDragId(itemId)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', String(itemId))
    },
    onDragOver: (e: DragEvent) => {
      if (dragId == null) return
      e.preventDefault()
      e.stopPropagation()
      setOverId(itemId)
    },
    onDrop: (e: DragEvent) => {
      if (dragId == null) return
      e.preventDefault()
      e.stopPropagation()
      if (overId != null) onDropReorder(dragId, overId, parentId)
      setDragId(null)
      setOverId(null)
    },
    onDragEnd: () => {
      setDragId(null)
      setOverId(null)
    },
  }
}

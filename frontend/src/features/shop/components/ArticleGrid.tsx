import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { ArticleCard } from './ArticleCard'
import { ArticleCardSkeleton } from './ArticleCardSkeleton'
import type { ArticleCardDto } from '../types/catalog'

const columns = {
  /** Full-width pages: 2 / 3 / 4 columns. */
  wide: 'grid-cols-2 md:grid-cols-3 xl:grid-cols-4',
  /** Next to the catalog sidebar: 2 / 3, then 4 once there is room. */
  withSidebar: 'grid-cols-2 md:grid-cols-3 min-[85rem]:grid-cols-4',
} as const

/** Product grid with matching skeletons while loading and an empty state slot. */
export function ArticleGrid({
  articles,
  loading,
  empty,
  layout = 'wide',
  skeletonCount = 8,
  eagerCount = 2,
}: {
  articles: ArticleCardDto[]
  loading: boolean
  empty?: ReactNode
  layout?: keyof typeof columns
  skeletonCount?: number
  eagerCount?: number
}) {
  const grid = clsx('grid gap-x-4 gap-y-10 md:gap-x-6 xl:gap-y-14', columns[layout])

  if (loading) {
    return (
      <div className={grid}>
        {Array.from({ length: skeletonCount }, (_, i) => (
          <ArticleCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (articles.length === 0) return <>{empty}</>

  return (
    <div className={grid}>
      {articles.map((a, i) => (
        <ArticleCard key={a.id} {...a} eager={i < eagerCount} />
      ))}
    </div>
  )
}

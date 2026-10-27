import { Skeleton } from '../../../components/ui/Skeleton'

/** Loading placeholder with the same shape as ArticleCard, so nothing shifts when data arrives. */
export function ArticleCardSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="aspect-[3/2] w-full" />
      <div className="space-y-2 pt-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    </div>
  )
}

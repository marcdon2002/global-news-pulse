import { Skeleton } from '@/components/ui/skeleton'

/** Skeleton for a single KPI card */
export function KpiSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4" aria-busy="true">
      {/* Eyebrow */}
      <Skeleton className="h-2.5 w-24" />
      {/* Value */}
      <Skeleton className="h-7 w-20" />
      {/* Optional sub-row */}
      <Skeleton className="h-1 w-9" />
    </div>
  )
}

/** Skeleton for a table row */
function TableRowSkeleton() {
  return (
    <tr>
      {/* Title */}
      <td className="p-2"><Skeleton className="h-4 w-full max-w-[260px]" /></td>
      {/* Domain */}
      <td className="p-2"><div className="flex items-center gap-2"><Skeleton className="size-6 rounded-full" /><Skeleton className="h-4 w-24" /></div></td>
      {/* Source country */}
      <td className="p-2"><Skeleton className="h-4 w-10" /></td>
      {/* Language */}
      <td className="p-2"><Skeleton className="h-4 w-10" /></td>
      {/* Seen date */}
      <td className="p-2"><Skeleton className="h-4 w-32" /></td>
      {/* Open */}
      <td className="p-2"><Skeleton className="size-7 rounded-md" /></td>
    </tr>
  )
}

interface TableSkeletonProps {
  rows?: number
}

/** Skeleton for the articles table body */
export function TableSkeleton({ rows = 6 }: TableSkeletonProps) {
  return (
    <tbody aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <TableRowSkeleton key={i} />
      ))}
    </tbody>
  )
}

/** Skeleton for a single article card (mobile) */
export function ArticleCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4 border border-border rounded-lg bg-card" aria-busy="true">
      <div className="flex items-center gap-2">
        <Skeleton className="size-6 rounded-full" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="flex gap-3">
        <Skeleton className="h-3 w-10" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  )
}

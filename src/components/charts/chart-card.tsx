import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface ChartCardProps {
  title: string
  description?: string
  eyebrow?: string
  isLoading: boolean
  isEmpty: boolean
  error?: string | null
  onRetry?: () => void
  children: ReactNode
  className?: string
}

export function ChartCard({
  title,
  description,
  eyebrow,
  isLoading,
  isEmpty,
  error,
  onRetry,
  children,
  className,
}: ChartCardProps) {
  return (
    <Card
      className={cn(
        // Unified surface: hairline --border, 8 px radius (rounded-md), no shadow.
        // ring-0 neutralises the ui/Card primitive's default `ring-1 ring-foreground/10`
        // which was producing the off-feeling whitish edge.
        'gap-0 py-0 overflow-hidden bg-card text-card-fg',
        'rounded-md border border-border ring-0 shadow-none',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[10.5px] font-semibold font-mono uppercase tracking-[0.08em] text-fg-subtle mb-0.5">
              {eyebrow}
            </p>
          )}
          <p className="text-[14px] font-semibold leading-snug text-fg">{title}</p>
          {description && (
            <p className="text-[12px] text-fg-muted leading-snug mt-0.5">{description}</p>
          )}
        </div>
      </div>

      <div className="p-4">
        {isLoading ? (
          <div aria-busy="true">
            <div className="gnp-skeleton h-[220px] w-full rounded-md" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-[12.5px] text-destructive">{error}</p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="text-xs font-medium text-[var(--primary)] underline underline-offset-2 hover:text-[var(--primary-hover)] transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        ) : isEmpty ? (
          <p className="text-[12.5px] text-fg-muted text-center py-10">No data available</p>
        ) : (
          children
        )}
      </div>
    </Card>
  )
}

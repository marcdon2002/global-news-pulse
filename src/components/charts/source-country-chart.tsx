import type { BreakdownItem } from '@/lib/types'
import { ChartCard } from './chart-card'

interface SourceCountryChartProps {
  items: BreakdownItem[]
  isLoading: boolean
  error: string | null
  onRetry?: () => void
}

const MAX_ROWS = 8

function BarRow({ item }: { item: BreakdownItem }) {
  const pct = Math.max(0, Math.min(100, item.percentage))
  return (
    <div className="grid grid-cols-[96px_1fr_auto] items-center gap-3 py-0.5">
      {/* Label — country name, sentence-case, primary fg for hierarchy */}
      <span
        className="text-[12px] font-medium text-fg truncate"
        title={item.name}
      >
        {item.name}
      </span>

      {/* Bar — muted track, full-opacity accent fill */}
      <div className="relative h-[6px] rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            backgroundColor: 'var(--chart-2)',
            transition: 'width .5s ease-out',
          }}
        />
      </div>

      {/* Value — mono tabular for alignment; percentage primary, count subtle */}
      <span className="flex items-baseline gap-1.5 whitespace-nowrap">
        <span className="text-[12px] font-mono font-semibold tabular-nums text-fg">
          {Math.round(pct)}%
        </span>
        <span className="text-[11px] font-mono tabular-nums text-fg-subtle">
          {item.count.toLocaleString()}
        </span>
      </span>
    </div>
  )
}

function SkeletonRow() {
  return (
    <div className="grid grid-cols-[96px_1fr_auto] items-center gap-3 py-0.5">
      <div className="gnp-skeleton h-3 rounded" />
      <div className="gnp-skeleton h-[6px] rounded-full" />
      <div className="gnp-skeleton h-3 rounded w-[60px]" />
    </div>
  )
}

export function SourceCountryChart({
  items,
  isLoading,
  error,
  onRetry,
}: SourceCountryChartProps) {
  const capped = items.slice(0, MAX_ROWS)
  const isEmpty = !isLoading && !error && items.length === 0

  return (
    <ChartCard
      title="Source countries"
      description="Top countries by article count"
      isLoading={false}
      isEmpty={false}
      error={null}
    >
      {isLoading ? (
        <div aria-busy="true" className="flex flex-col gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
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
        <p className="text-[12.5px] text-fg-muted py-6 text-center">No data available</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {capped.map((item) => (
            <BarRow key={item.name} item={item} />
          ))}
        </div>
      )}
    </ChartCard>
  )
}

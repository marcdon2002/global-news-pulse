import type { CSSProperties } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatTone, formatNumber } from '@/lib/utils'
import type { NewsDashboardData } from '@/lib/types'
import { cn } from '@/lib/utils'

export interface KpiCardsProps {
  data: NewsDashboardData | null
  isLoading: boolean
  error: string | null
}

/** Eyebrow label — 10.5px mono uppercase with fg-subtle */
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10.5px] font-semibold font-mono uppercase tracking-[0.08em] text-fg-subtle">
      {children}
    </span>
  )
}

/** KPI value — 24px / 600 mono tabular leading-none */
function KpiValue({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'text-2xl font-semibold font-mono tabular-nums leading-none mt-2 text-fg',
        className
      )}
    >
      {children}
    </span>
  )
}

/**
 * Tone indicator bar — 36 × 4 px track, fill grows from center.
 * Positive fills right half, negative fills left half.
 * Uses role="meter" with aria attributes per spec.
 */
function ToneBar({ tone }: { tone: number }) {
  const clampedTone = Math.max(-10, Math.min(10, tone))
  const fillPct = (Math.abs(clampedTone) / 10) * 50 // max 50% of track width

  const isPos = clampedTone > 0.5
  const isNeg = clampedTone < -0.5

  const color = isPos
    ? 'var(--tone-pos)'
    : isNeg
    ? 'var(--tone-neg)'
    : 'var(--tone-neu)'

  return (
    <div
      role="meter"
      aria-valuemin={-10}
      aria-valuemax={10}
      aria-valuenow={Math.round(clampedTone)}
      aria-label={`Average tone: ${formatTone(tone)}`}
      className="relative h-1 rounded-full overflow-hidden"
      style={{ width: 36, background: 'var(--muted)' }}
    >
      {isPos && (
        <div
          className="absolute top-0 h-full rounded-full"
          style={{
            background: color,
            left: '50%',
            width: `${fillPct}%`,
          } as CSSProperties}
        />
      )}
      {isNeg && (
        <div
          className="absolute top-0 h-full rounded-full"
          style={{
            background: color,
            right: '50%',
            width: `${fillPct}%`,
          } as CSSProperties}
        />
      )}
      {!isPos && !isNeg && (
        <div
          className="absolute top-0 h-full w-0.5 rounded-full"
          style={{
            background: color,
            left: 'calc(50% - 1px)',
          } as CSSProperties}
        />
      )}
    </div>
  )
}

export function KpiCards({ data, isLoading, error }: KpiCardsProps) {
  const showSkeleton = isLoading && !data

  if (showSkeleton) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3" aria-busy="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="border border-border-strong bg-card rounded-md p-4">
            <Skeleton className="h-2.5 w-24" />
            <Skeleton className="h-7 w-20 mt-2" />
            {i === 1 && <Skeleton className="h-2 w-32 mt-3" />}
          </div>
        ))}
      </div>
    )
  }

  const articles = data?.articles.length ?? null
  const averageTone = data?.averageTone ?? null
  const topSourceCountry = data?.topSourceCountry ?? null
  const topLanguage = data?.topLanguage ?? null

  // Show "—" for all values if there's an error and no data
  const showDash = error && !data

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {/* Articles returned */}
      <div className="border border-border-strong bg-card rounded-md p-4">
        <div className="flex flex-col">
          <Eyebrow>Articles returned</Eyebrow>
          <KpiValue>
            {showDash || articles === null ? '—' : formatNumber(articles)}
          </KpiValue>
        </div>
      </div>

      {/* Average Tone */}
      <div className="border border-border-strong bg-card rounded-md p-4">
        <div className="flex flex-col">
          <Eyebrow>Average tone</Eyebrow>
          <KpiValue
            className={
              !showDash && averageTone !== null
                ? averageTone > 0.5
                  ? 'text-[var(--tone-pos)]'
                  : averageTone < -0.5
                  ? 'text-[var(--tone-neg)]'
                  : ''
                : ''
            }
          >
            {showDash || averageTone === null ? '—' : formatTone(averageTone)}
          </KpiValue>
          {!showDash && averageTone !== null && (
            <div className="mt-3">
              <ToneBar tone={averageTone} />
            </div>
          )}
        </div>
      </div>

      {/* Top Source Country */}
      <div className="border border-border-strong bg-card rounded-md p-4">
        <div className="flex flex-col">
          <Eyebrow>Top source country</Eyebrow>
          <KpiValue className="uppercase tracking-wide">
            {showDash ? '—' : (topSourceCountry ?? '—')}
          </KpiValue>
        </div>
      </div>

      {/* Top Language */}
      <div className="border border-border-strong bg-card rounded-md p-4">
        <div className="flex flex-col">
          <Eyebrow>Top language</Eyebrow>
          <KpiValue className="uppercase tracking-wide">
            {showDash ? '—' : (topLanguage ?? '—')}
          </KpiValue>
        </div>
      </div>
    </div>
  )
}

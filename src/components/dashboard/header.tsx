import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ThemeToggle } from '@/components/dashboard/theme-toggle'
import { BrandLogo } from '@/components/dashboard/brand-logo'
import { cn } from '@/lib/utils'
import type { TimeRange } from '@/lib/types'

const TIME_RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
]

const MIN_SPIN_MS = 700

export interface HeaderProps {
  topic: string
  onTopicChange: (s: string) => void
  timeRange: TimeRange
  onTimeRangeChange: (r: TimeRange) => void
  isLoading: boolean
  onRefresh: () => void
  onOpenCommand: () => void
  lastUpdated: Date | null
}

export function Header({
  topic,
  onTopicChange,
  timeRange,
  onTimeRangeChange,
  isLoading,
  onRefresh,
  onOpenCommand,
  lastUpdated,
}: HeaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(topic)

  const [pendingClick, setPendingClick] = useState(false)
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isSpinning = isLoading || pendingClick

  useEffect(() => {
    setDraft(topic)
  }, [topic])

  useEffect(() => {
    return () => {
      if (pendingTimerRef.current) clearTimeout(pendingTimerRef.current)
    }
  }, [])

  const commit = () => {
    const trimmed = draft.trim()
    if (!trimmed) return
    if (trimmed === topic) return
    onTopicChange(trimmed)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commit()
      inputRef.current?.blur()
    }
  }

  const handleRefreshClick = () => {
    if (isSpinning) return
    setPendingClick(true)
    if (pendingTimerRef.current) clearTimeout(pendingTimerRef.current)
    pendingTimerRef.current = setTimeout(() => {
      setPendingClick(false)
    }, MIN_SPIN_MS)
    onRefresh()
  }

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border/70 bg-bg-elevated/80 backdrop-blur-md supports-[backdrop-filter]:bg-bg-elevated/55">
      {/* Hairline top accent — quiet "instrument edge" */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--border) 18%, var(--border-strong) 50%, var(--border) 82%, transparent 100%)',
        }}
      />

      <div className="relative mx-auto flex h-16 max-w-[1440px] items-center px-4 md:px-6">
        {/* ─── Brand: pin-and-globe mark + masthead lockup ─── */}
        <a
          href="/"
          aria-label="Global News Pulse — home"
          className="flex flex-shrink-0 items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          onClick={(e) => e.preventDefault()}
        >
          <BrandLogo size={52} className="flex-shrink-0" />
          <div className="hidden flex-col leading-none sm:flex">
            <span className="text-[20px] font-bold tracking-[-0.01em] text-fg">
              Pulse
            </span>
            <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-fg-subtle [font-family:var(--font-mono)]">
              Global News
            </span>
          </div>
        </a>

        {/* ─── Hairline spine — separates brand from working area ─── */}
        <span
          aria-hidden="true"
          className="mx-4 hidden h-7 w-px bg-border md:block lg:mx-6"
        />

        {/* ─── Search — hero element via InputGroup ─── */}
        <div className="relative min-w-0 max-w-[720px] flex-1">
          <InputGroup className="h-10 rounded-md border-border bg-input/40 transition-colors focus-within:border-border-strong focus-within:bg-bg-elevated">
            <InputGroupAddon align="inline-start" aria-hidden="true">
              <Search className="size-4 text-fg-subtle" />
            </InputGroupAddon>
            <InputGroupInput
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={commit}
              placeholder="Search a topic — e.g. climate, AI, election"
              aria-label="Topic search"
              className="text-sm font-medium text-fg placeholder:font-normal placeholder:text-fg-subtle"
            />
            <InputGroupAddon align="inline-end">
              <button
                type="button"
                tabIndex={-1}
                onClick={onOpenCommand}
                aria-label="Open command palette"
                className="inline-flex h-[26px] items-center gap-px rounded border border-border bg-bg-elevated px-1.5 text-[10px] font-semibold text-fg-subtle shadow-xs transition-colors hover:border-border-strong hover:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [font-family:var(--font-mono)]"
              >
                <span aria-hidden="true">⌘</span>
                <span>K</span>
              </button>
            </InputGroupAddon>
          </InputGroup>
        </div>

        {/* ─── Right cluster — tab controls + actions.
            ml-auto anchors this group to the right edge of the 1440 container
            so brand-left / actions-right stay flush even when the search
            doesn't grow to fill all the slack. ─── */}
        <div className="ml-auto flex flex-shrink-0 items-center gap-1.5 pl-4 lg:gap-2 lg:pl-6">
          {/* Time range — segmented control. Active tab gets a soft elevated
              pill so it reads as a control unit, not loose text labels. */}
          <div
            role="group"
            aria-label="Time range"
            className="inline-flex items-center gap-0.5 rounded-md border border-border bg-input/40 p-0.5"
          >
            {TIME_RANGE_OPTIONS.map(({ value, label }) => {
              const active = value === timeRange
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (!active) onTimeRangeChange(value)
                  }}
                  className={cn(
                    'relative inline-flex h-7 min-w-[36px] items-center justify-center rounded-[5px] px-2 text-[11px] font-semibold tabular-nums tracking-wide transition-colors duration-150 [font-family:var(--font-mono)]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                    active
                      ? 'bg-bg-elevated text-fg shadow-xs'
                      : 'text-fg-subtle hover:text-fg-muted',
                  )}
                >
                  {label}
                </button>
              )
            })}
          </div>

          {/* Hairline divider — separates view controls from actions */}
          <span
            aria-hidden="true"
            className="mx-1 hidden h-5 w-px bg-border md:block"
          />

          {/* Refresh — ghost icon, swaps to Spinner mid-flight */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleRefreshClick}
                  disabled={isSpinning}
                  aria-label="Refresh data"
                  aria-busy={isSpinning}
                  className="size-9 flex-shrink-0 rounded-md text-fg-muted hover:bg-muted hover:text-fg disabled:opacity-100"
                >
                  {isSpinning ? (
                    <Spinner className="size-4 text-fg" />
                  ) : (
                    <RefreshCw className="size-4" />
                  )}
                </Button>
              }
            />
            <TooltipContent side="bottom">
              <span className="text-[11px] [font-family:var(--font-mono)]">
                {isSpinning
                  ? 'Refreshing…'
                  : lastUpdated
                    ? `Last refresh ${lastUpdated.toLocaleTimeString()}`
                    : 'Refresh data'}
              </span>
            </TooltipContent>
          </Tooltip>

          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

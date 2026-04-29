import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ExternalLink, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/dashboard/empty-state'
import { ErrorState } from '@/components/dashboard/error-state'
import { TableSkeleton, ArticleCardSkeleton } from '@/components/dashboard/loading-skeleton'
import { formatSeenDate, parseSeenDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { GdeltArticle, TimeRange } from '@/lib/types'

export interface ArticlesTableProps {
  articles: GdeltArticle[]
  isLoading: boolean
  error: string | null
  timeRange: TimeRange
  onSelectArticle: (a: GdeltArticle) => void
  onRetry?: () => void
}

interface TimeFilterOption {
  value: string
  label: string
  windowMs: number | null
}

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

// Filter presets are scoped to the header's time range. The "All" option always
// matches the full window, so the user can't accidentally select a recency
// filter wider than the data they're seeing.
function getTimeFilterOptions(timeRange: TimeRange): TimeFilterOption[] {
  switch (timeRange) {
    case '24h':
      return [
        { value: 'all', label: 'All (24h)', windowMs: null },
        { value: '1h', label: 'Last hour', windowMs: HOUR },
        { value: '6h', label: 'Last 6 hours', windowMs: 6 * HOUR },
        { value: '12h', label: 'Last 12 hours', windowMs: 12 * HOUR },
      ]
    case '7d':
      return [
        { value: 'all', label: 'All (7 days)', windowMs: null },
        { value: '24h', label: 'Last 24 hours', windowMs: DAY },
        { value: '3d', label: 'Last 3 days', windowMs: 3 * DAY },
      ]
    case '30d':
      return [
        { value: 'all', label: 'All (30 days)', windowMs: null },
        { value: '24h', label: 'Last 24 hours', windowMs: DAY },
        { value: '7d', label: 'Last 7 days', windowMs: 7 * DAY },
        { value: '14d', label: 'Last 14 days', windowMs: 14 * DAY },
      ]
  }
}

/** Derive 2-char initials from a domain, stripping www. */
function domainInitials(domain: string): string {
  const stripped = domain.replace(/^www\./, '')
  return stripped.slice(0, 2).toUpperCase()
}

// ---------------------------------------------------------------------------
// Plain column header — used for non-filterable columns.
// ---------------------------------------------------------------------------

function ColHead({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <TableHead
      className={cn(
        'text-[10.5px] font-semibold font-mono uppercase tracking-[0.08em] text-fg-subtle py-2.5 px-3',
        className,
      )}
    >
      {children}
    </TableHead>
  )
}

// ---------------------------------------------------------------------------
// Filter trigger styling — shared className for the three filterable headers.
// We don't wrap in a custom forwardRef component because Base UI's
// DropdownMenuTrigger already renders a <button> by default — we just
// style it via className and pass label / badge / caret as children.
// ---------------------------------------------------------------------------

function filterTriggerClass(isActive: boolean): string {
  return cn(
    'group inline-flex items-center gap-1.5 -mx-1 px-1 py-0.5 rounded-sm transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
    isActive ? 'text-fg' : 'text-fg-subtle hover:text-fg-muted',
  )
}

function FilterCaret({ active }: { active: boolean }) {
  return (
    <ChevronDown
      className={cn(
        'size-3 transition-opacity',
        active ? 'opacity-90' : 'opacity-45 group-hover:opacity-80',
      )}
      aria-hidden="true"
    />
  )
}

function FilterBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] font-bold leading-none text-accent-fg">
      {children}
    </span>
  )
}

function FilterLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10.5px] font-semibold font-mono uppercase tracking-[0.08em]">
      {children}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ArticlesTable({
  articles,
  isLoading,
  error,
  timeRange,
  onSelectArticle,
  onRetry,
}: ArticlesTableProps) {
  // ── Filter state ────────────────────────────────────────────────────────
  const [countryFilter, setCountryFilter] = useState<Set<string>>(new Set())
  const [languageFilter, setLanguageFilter] = useState<Set<string>>(new Set())
  const [timeFilter, setTimeFilter] = useState<string>('all')

  const timeFilterOptions = useMemo(() => getTimeFilterOptions(timeRange), [timeRange])

  // Reset filters whenever the source dataset changes (e.g. topic/region
  // switch). Keeps stale filter values from silently hiding all rows.
  useEffect(() => {
    setCountryFilter(new Set())
    setLanguageFilter(new Set())
    setTimeFilter('all')
  }, [articles])

  // When the header time range changes, the preset list changes too. Reset to
  // 'all' so we never end up with a value that no longer exists in the menu.
  useEffect(() => {
    setTimeFilter('all')
  }, [timeRange])

  // ── Derived: distinct values for the dropdowns ──────────────────────────
  const distinctCountries = useMemo(() => {
    const set = new Set<string>()
    for (const a of articles) {
      if (a.sourcecountry) set.add(a.sourcecountry)
    }
    return [...set].sort()
  }, [articles])

  const distinctLanguages = useMemo(() => {
    const set = new Set<string>()
    for (const a of articles) {
      if (a.language) set.add(a.language)
    }
    return [...set].sort()
  }, [articles])

  // ── Derived: filtered articles ──────────────────────────────────────────
  const filteredArticles = useMemo(() => {
    const tw = timeFilterOptions.find((t) => t.value === timeFilter)?.windowMs ?? null
    const cutoff = tw ? Date.now() - tw : null

    return articles.filter((a) => {
      if (countryFilter.size > 0) {
        if (!a.sourcecountry || !countryFilter.has(a.sourcecountry)) return false
      }
      if (languageFilter.size > 0) {
        if (!a.language || !languageFilter.has(a.language)) return false
      }
      if (cutoff !== null) {
        const d = parseSeenDate(a.seendate)
        if (!d || d.getTime() < cutoff) return false
      }
      return true
    })
  }, [articles, countryFilter, languageFilter, timeFilter, timeFilterOptions])

  const filtersActive =
    countryFilter.size > 0 || languageFilter.size > 0 || timeFilter !== 'all'

  const clearAllFilters = () => {
    setCountryFilter(new Set())
    setLanguageFilter(new Set())
    setTimeFilter('all')
  }

  const toggleSetValue = (
    setter: (next: Set<string>) => void,
    current: Set<string>,
    value: string,
  ) => {
    const next = new Set(current)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    setter(next)
  }

  // ── Render branches ─────────────────────────────────────────────────────
  if (error && !isLoading && articles.length === 0) {
    return (
      <ErrorState
        title="GDELT request failed"
        description={error}
        onRetry={onRetry}
      />
    )
  }

  const hasArticles = articles.length > 0
  const hasFilteredArticles = filteredArticles.length > 0
  const isEmpty = !isLoading && !error && !hasArticles
  const isFilteredEmpty = !isLoading && !error && hasArticles && !hasFilteredArticles

  const timeFilterLabel =
    timeFilterOptions.find((t) => t.value === timeFilter)?.label ?? 'All'

  return (
    <>
      {/* Desktop: Table */}
      <div
        className="hidden md:block w-full overflow-hidden border border-border bg-card rounded-md"
        aria-live="polite"
        aria-label="Articles list"
      >
        <ScrollArea className="h-[640px]">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-muted border-b border-border-strong [&_tr]:border-0">
              <TableRow className="border-0 hover:bg-transparent">
                <ColHead className="w-full min-w-[200px]">Title</ColHead>
                <ColHead className="min-w-[160px]">Source domain</ColHead>

                {/* Country filter */}
                <TableHead className="min-w-[110px] py-2.5 px-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className={filterTriggerClass(countryFilter.size > 0)}
                    >
                      <FilterLabel>Country</FilterLabel>
                      {countryFilter.size > 0 && (
                        <FilterBadge>{countryFilter.size}</FilterBadge>
                      )}
                      <FilterCaret active={countryFilter.size > 0} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-56">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle">
                          Filter by country
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <div className="max-h-[260px] overflow-y-auto">
                          {distinctCountries.length === 0 ? (
                            <DropdownMenuItem disabled className="text-fg-subtle">
                              No countries available
                            </DropdownMenuItem>
                          ) : (
                            distinctCountries.map((country) => (
                              <DropdownMenuCheckboxItem
                                key={country}
                                checked={countryFilter.has(country)}
                                onCheckedChange={() =>
                                  toggleSetValue(setCountryFilter, countryFilter, country)
                                }
                                closeOnClick={false}
                                className="font-mono text-[11.5px] uppercase tracking-wide"
                              >
                                {country}
                              </DropdownMenuCheckboxItem>
                            ))
                          )}
                        </div>
                        {countryFilter.size > 0 && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setCountryFilter(new Set())}
                              className="text-[12px] text-fg-muted focus:text-fg data-highlighted:text-fg"
                            >
                              <X className="size-3.5" aria-hidden="true" />
                              Clear filter
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableHead>

                {/* Language filter */}
                <TableHead className="min-w-[110px] py-2.5 px-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className={filterTriggerClass(languageFilter.size > 0)}
                    >
                      <FilterLabel>Language</FilterLabel>
                      {languageFilter.size > 0 && (
                        <FilterBadge>{languageFilter.size}</FilterBadge>
                      )}
                      <FilterCaret active={languageFilter.size > 0} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-56">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle">
                          Filter by language
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <div className="max-h-[260px] overflow-y-auto">
                          {distinctLanguages.length === 0 ? (
                            <DropdownMenuItem disabled className="text-fg-subtle">
                              No languages available
                            </DropdownMenuItem>
                          ) : (
                            distinctLanguages.map((language) => (
                              <DropdownMenuCheckboxItem
                                key={language}
                                checked={languageFilter.has(language)}
                                onCheckedChange={() =>
                                  toggleSetValue(setLanguageFilter, languageFilter, language)
                                }
                                closeOnClick={false}
                                className="font-mono text-[11.5px] uppercase tracking-wide"
                              >
                                {language}
                              </DropdownMenuCheckboxItem>
                            ))
                          )}
                        </div>
                        {languageFilter.size > 0 && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setLanguageFilter(new Set())}
                              className="text-[12px] text-fg-muted focus:text-fg data-highlighted:text-fg"
                            >
                              <X className="size-3.5" aria-hidden="true" />
                              Clear filter
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableHead>

                {/* Time filter */}
                <TableHead className="min-w-[160px] py-2.5 px-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className={filterTriggerClass(timeFilter !== 'all')}
                    >
                      <FilterLabel>Seen date</FilterLabel>
                      {timeFilter !== 'all' && (
                        <FilterBadge>{timeFilterLabel}</FilterBadge>
                      )}
                      <FilterCaret active={timeFilter !== 'all'} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-subtle">
                          Filter by recency
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuRadioGroup
                          value={timeFilter}
                          onValueChange={setTimeFilter}
                        >
                          {timeFilterOptions.map((opt) => (
                            <DropdownMenuRadioItem
                              key={opt.value}
                              value={opt.value}
                              className="text-[12px]"
                            >
                              {opt.label}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableHead>

                <ColHead className="min-w-[48px] text-center">Open</ColHead>
              </TableRow>
            </TableHeader>

            {isLoading ? (
              <TableSkeleton rows={6} />
            ) : isEmpty ? (
              <TableBody>
                <TableRow className="hover:bg-transparent border-0">
                  <TableCell colSpan={6} className="p-0">
                    <EmptyState
                      title="No articles in this window"
                      description="Try a different topic, region, or time range"
                    />
                  </TableCell>
                </TableRow>
              </TableBody>
            ) : isFilteredEmpty ? (
              <TableBody>
                <TableRow className="hover:bg-transparent border-0">
                  <TableCell colSpan={6} className="p-0">
                    <EmptyState
                      title="No articles match the current filters"
                      description="Try adjusting country, language, or time."
                      action={
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={clearAllFilters}
                        >
                          Clear all filters
                        </Button>
                      }
                    />
                  </TableCell>
                </TableRow>
              </TableBody>
            ) : (
              <TableBody>
                {filteredArticles.map((article, i) => (
                  <TableRow
                    key={`${article.url}-${i}`}
                    className="border-b border-border last:border-b-0 hover:bg-muted/60 transition-colors cursor-pointer data-[state=selected]:bg-accent-soft"
                    onClick={() => onSelectArticle(article)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onSelectArticle(article)
                      }
                    }}
                  >
                    {/* Title */}
                    <TableCell className="px-3 py-3 max-w-0">
                      <span
                        title={article.title}
                        className="block truncate text-sm font-medium text-fg leading-tight"
                      >
                        {article.title}
                      </span>
                    </TableCell>

                    {/* Source domain */}
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar size="sm" className="size-6 flex-shrink-0">
                          <AvatarFallback className="text-[10px] font-mono font-medium bg-muted text-fg">
                            {domainInitials(article.domain)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-mono text-xs text-fg truncate max-w-[120px]">
                          {article.domain}
                        </span>
                      </div>
                    </TableCell>

                    {/* Source country */}
                    <TableCell className="px-3 py-3">
                      <span className="font-mono text-[11.5px] uppercase text-fg-muted tracking-wider">
                        {article.sourcecountry ?? '—'}
                      </span>
                    </TableCell>

                    {/* Language */}
                    <TableCell className="px-3 py-3">
                      <span className="font-mono text-[11.5px] uppercase text-fg-muted tracking-wider">
                        {article.language ?? '—'}
                      </span>
                    </TableCell>

                    {/* Seen date */}
                    <TableCell className="px-3 py-3">
                      <span className="font-mono text-[11.5px] text-fg-muted tabular-nums whitespace-nowrap">
                        {formatSeenDate(article.seendate)}
                      </span>
                    </TableCell>

                    {/* Open */}
                    <TableCell className="px-3 py-3 text-center">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Open article: ${article.title}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          window.open(article.url, '_blank', 'noopener,noreferrer')
                        }}
                        className="text-fg-subtle hover:text-fg"
                      >
                        <ExternalLink className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            )}
          </Table>
        </ScrollArea>
      </div>

      {/* Mobile: stacked cards */}
      <div
        className="flex flex-col gap-2 md:hidden"
        aria-live="polite"
        aria-label="Articles list"
      >
        {/* Mobile filter summary — only when at least one filter is active */}
        {filtersActive && hasArticles && (
          <div className="flex items-center justify-between text-[11px] font-mono text-fg-muted">
            <span>
              {filteredArticles.length} of {articles.length} shown
            </span>
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-accent hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}

        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <ArticleCardSkeleton key={i} />)
        ) : isEmpty ? (
          <EmptyState
            title="No articles in this window"
            description="Try a different topic, region, or time range"
          />
        ) : isFilteredEmpty ? (
          <EmptyState
            title="No articles match the current filters"
            description="Try adjusting country, language, or time."
            action={
              <Button variant="outline" size="sm" onClick={clearAllFilters}>
                Clear all filters
              </Button>
            }
          />
        ) : (
          filteredArticles.map((article, i) => (
            <div
              key={`${article.url}-mobile-${i}`}
              className="border border-border bg-card rounded-md p-3 space-y-1.5 cursor-pointer hover:bg-muted/60 transition-colors"
              onClick={() => onSelectArticle(article)}
              tabIndex={0}
              role="button"
              aria-label={`Open article: ${article.title}`}
              onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectArticle(article)
                }
              }}
            >
              <p className="text-[13px] font-medium text-fg leading-snug">
                {article.title}
              </p>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-fg-muted truncate">
                <span className="truncate max-w-[140px]">{article.domain}</span>
                {article.sourcecountry && (
                  <>
                    <span className="text-fg-subtle">·</span>
                    <span className="uppercase">{article.sourcecountry}</span>
                  </>
                )}
                <span className="text-fg-subtle">·</span>
                <span className="tabular-nums whitespace-nowrap">
                  {formatSeenDate(article.seendate)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  )
}

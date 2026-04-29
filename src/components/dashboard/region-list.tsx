import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { NewsRegion } from '@/lib/types'

interface RegionListProps {
  regions: NewsRegion[]
  selectedRegionId: string | null
  onSelectRegion: (region: NewsRegion | null) => void
  /**
   * 'list'  — vertical scrollable list for desktop sidebar
   * 'chips' — horizontally wrappable chip grid for mobile
   */
  variant: 'list' | 'chips'
}

/**
 * RegionList renders all available regions.
 * SPECIAL: clicking the region with id 'world' calls onSelectRegion(null)
 * because the spec treats "World" as a global/no-filter selection.
 */
export function RegionList({ regions, selectedRegionId, onSelectRegion, variant }: RegionListProps) {
  const handleSelect = (region: NewsRegion) => {
    // "World" is treated as null — no geographic filter applied
    if (region.id === 'world') {
      onSelectRegion(null)
    } else {
      onSelectRegion(region)
    }
  }

  // Determine the effective selected id for highlight logic:
  // null (world) → highlight the 'world' entry
  const effectiveSelectedId = selectedRegionId === null ? 'world' : selectedRegionId

  if (variant === 'chips') {
    return (
      <div className="flex flex-wrap gap-2 p-3">
        {regions.map((region) => {
          const isSelected = region.id === effectiveSelectedId
          return (
            <button
              key={region.id}
              tabIndex={0}
              onClick={() => handleSelect(region)}
              aria-pressed={isSelected}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 border text-[12px] transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset',
                isSelected
                  ? 'border-accent/30 bg-accent-soft text-accent-fg'
                  : 'border-border text-fg-muted hover:bg-muted hover:text-fg'
              )}
            >
              <span
                className="inline-block size-1.5 rounded-full flex-shrink-0"
                style={{ background: isSelected ? 'var(--accent-fg)' : 'var(--fg-subtle)' }}
                aria-hidden="true"
              />
              {region.label}
            </button>
          )
        })}
      </div>
    )
  }

  // variant === 'list'
  // NB: every row reserves 2 px of left border (transparent → accent on select)
  // so labels never jump horizontally when toggling selection.
  return (
    <ScrollArea className="h-full">
      <div className="flex flex-col py-1">
        {regions.map((region) => {
          const isSelected = region.id === effectiveSelectedId
          return (
            <button
              key={region.id}
              tabIndex={0}
              onClick={() => handleSelect(region)}
              aria-pressed={isSelected}
              data-selected={isSelected}
              className={cn(
                'w-full flex items-center justify-between gap-2 min-h-9 pl-[10px] pr-3 text-left text-[13px] transition-colors',
                'border-l-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset',
                isSelected
                  ? 'bg-accent-soft text-accent-fg border-accent'
                  : 'text-fg hover:bg-muted border-transparent'
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="inline-block size-1.5 rounded-full flex-shrink-0"
                  style={{ background: isSelected ? 'var(--accent-fg)' : 'var(--fg-subtle)' }}
                  aria-hidden="true"
                />
                <span className="truncate">{region.name}</span>
              </div>
              <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-subtle flex-shrink-0">
                {region.label}
              </span>
            </button>
          )
        })}
      </div>
    </ScrollArea>
  )
}

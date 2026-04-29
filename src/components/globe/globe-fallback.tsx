import type { NewsRegion } from '@/lib/types'

interface GlobeFallbackProps {
  regions: NewsRegion[]
  selectedRegionId: string | null
  onSelectRegion: (region: NewsRegion | null) => void
  hoveredRegionId: string | null
  onHoverRegion: (region: NewsRegion | null) => void
}

/**
 * GlobeFallback — 2/3-column grid of region cards for WebGL-unavailable path.
 * Each card is a focusable button with identical select/hover behavior to the 3D globe.
 */
export function GlobeFallback({
  regions,
  selectedRegionId,
  onSelectRegion,
  hoveredRegionId,
  onHoverRegion,
}: GlobeFallbackProps) {
  return (
    <div
      className="w-full h-full overflow-y-auto p-4"
      role="group"
      aria-label="Select news region"
    >
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2">
        {regions.map((region) => {
          const isSelected = region.id === selectedRegionId
          const isHovered = region.id === hoveredRegionId

          return (
            <button
              key={region.id}
              type="button"
              aria-pressed={isSelected}
              tabIndex={0}
              onClick={() => onSelectRegion(isSelected ? null : region)}
              onMouseEnter={() => onHoverRegion(region)}
              onMouseLeave={() => onHoverRegion(null)}
              className={[
                'border rounded-md p-4 flex items-center gap-3 transition-colors text-left w-full',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg-elevated',
                isSelected
                  ? 'bg-accent-soft text-accent-fg border-[--accent]/30'
                  : isHovered
                    ? 'bg-muted border-border-strong text-card-fg'
                    : 'border-border bg-card text-card-fg hover:bg-muted hover:border-border-strong',
              ].join(' ')}
            >
              {/* Marker color dot */}
              <span
                className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{
                  background: isSelected
                    ? 'var(--marker-selected)'
                    : isHovered
                      ? 'var(--marker-hover)'
                      : 'var(--marker)',
                }}
                aria-hidden="true"
              />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium leading-tight truncate">
                  {region.name}
                </span>
                <span
                  className="text-fg-subtle font-mono truncate"
                  style={{ fontSize: '10.5px', lineHeight: 1.4 }}
                >
                  {region.label}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

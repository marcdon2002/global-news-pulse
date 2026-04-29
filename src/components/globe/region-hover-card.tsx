import { ArrowRight, Globe2 } from 'lucide-react'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import type { NewsRegion } from '@/lib/types'

const CARD_WIDTH = 296
const CURSOR_OFFSET = 18
const ESTIMATED_HEIGHT = 220

// Region-id → ISO-3166 alpha-2 code. Most region ids already match the
// ISO-2 code, but a few don't:
//   - 'uk' (United Kingdom) → 'GB'
//   - 'world' / 'me' have no single country flag.
const REGION_ID_TO_ISO2: Record<string, string> = {
  uk: 'GB',
}

function regionFlagEmoji(regionId: string): string {
  if (regionId === 'world' || regionId === 'me') return ''
  const iso = (REGION_ID_TO_ISO2[regionId] ?? regionId).toUpperCase()
  if (!/^[A-Z]{2}$/.test(iso)) return ''
  return iso.replace(/./g, (c) =>
    String.fromCodePoint(127397 + c.charCodeAt(0)),
  )
}

function formatLat(n: number): string {
  return `${Math.abs(n).toFixed(2)}° ${n >= 0 ? 'N' : 'S'}`
}

function formatLng(n: number): string {
  return `${Math.abs(n).toFixed(2)}° ${n >= 0 ? 'E' : 'W'}`
}

/**
 * Human-readable country list for the region. The internal `gdeltQuery` uses
 * FIPS-10-4 codes inside `(sourcecountry:XX OR ...)` clauses — surfacing that
 * raw clause to end users is meaningless. For multi-country regions we keep
 * the country list hard-coded next to the region definition; for single-
 * country regions we just show the name; for "world" we say global.
 */
function getCoverageList(region: NewsRegion): string {
  if (region.id === 'world') return 'Global — all countries'
  if (region.id === 'me') return 'Israel, Saudi Arabia, UAE, Iran, Jordan'
  return region.name
}

export interface RegionHoverCardProps {
  region: NewsRegion
  isSelected: boolean
  cursor: { x: number; y: number; containerWidth: number; containerHeight: number }
  className?: string
}

export function RegionHoverCard({
  region,
  isSelected,
  cursor,
  className,
}: RegionHoverCardProps) {
  const isWorld = region.id === 'world'
  const flag = regionFlagEmoji(region.id)
  const coverage = getCoverageList(region)

  // Edge-aware placement: flip across the cursor when we'd overflow the
  // globe container. Keeps the card fully visible without ever covering
  // the pin itself (the cursor sits at one corner of the card, never
  // inside it).
  const flipX = cursor.x + CARD_WIDTH + CURSOR_OFFSET > cursor.containerWidth
  const flipY = cursor.y + ESTIMATED_HEIGHT + CURSOR_OFFSET > cursor.containerHeight
  const left = flipX
    ? Math.max(8, cursor.x - CARD_WIDTH - CURSOR_OFFSET)
    : cursor.x + CURSOR_OFFSET
  const top = flipY
    ? Math.max(8, cursor.y - ESTIMATED_HEIGHT - CURSOR_OFFSET)
    : cursor.y + CURSOR_OFFSET

  return (
    <Card
      size="sm"
      role="status"
      aria-live="polite"
      style={{ left, top, width: CARD_WIDTH }}
      className={cn(
        'pointer-events-none absolute z-20 shadow-lg ring-border-strong/30 animate-in fade-in-0 zoom-in-95 duration-150',
        className,
      )}
    >
      <CardHeader className="px-4">
        <div className="flex items-center gap-3">
          {flag ? (
            <span
              aria-hidden="true"
              className="text-[26px] leading-none drop-shadow-sm"
            >
              {flag}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex size-7 flex-shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"
            >
              <Globe2 className="size-3.5" />
            </span>
          )}

          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-[15px] leading-tight">
              {region.name}
            </CardTitle>
            <div className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-fg-subtle">
              {isWorld ? 'Global' : region.label}
            </div>
          </div>

          {isSelected && (
            <Badge
              variant="secondary"
              className="flex-shrink-0 border-transparent bg-accent-soft px-1.5 py-px font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-accent"
            >
              Selected
            </Badge>
          )}
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="grid gap-2.5 px-4">
        <KeyValueRow label="Coords">
          <span className="font-mono tabular-nums">
            {formatLat(region.lat)} · {formatLng(region.lng)}
          </span>
        </KeyValueRow>
        <KeyValueRow label="Includes">
          <span className="text-fg">{coverage}</span>
        </KeyValueRow>
      </CardContent>

      <CardFooter className="px-4 py-2">
        <div className="flex w-full items-center justify-between gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]">
          <span className="text-fg-subtle">
            {isSelected ? 'Currently active' : 'News filter'}
          </span>
          <span className="flex items-center gap-1 text-accent">
            {isSelected ? 'Click to deselect' : 'Click pin to filter'}
            <ArrowRight className="size-3" />
          </span>
        </div>
      </CardFooter>
    </Card>
  )
}

function KeyValueRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-[12px]">
      <span className="flex-shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
        {label}
      </span>
      <span className="text-right text-fg-muted">{children}</span>
    </div>
  )
}

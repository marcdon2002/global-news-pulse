import { Component, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { NewsRegion } from '@/lib/types'
import { useWebGLSupport } from '@/hooks/use-webgl-support'
import { GlobeCanvas } from './globe-canvas'
import { GlobeBackdrop } from './globe-backdrop'
import { GlobeFallback } from './globe-fallback'
import { GlobeLegend } from './globe-legend'
import { GlobeHelperCaption } from './globe-helper-caption'
import { RegionHoverCard } from './region-hover-card'

// ---------------------------------------------------------------------------
// Error Boundary
// ---------------------------------------------------------------------------

interface ErrorBoundaryState {
  failed: boolean
}

interface ErrorBoundaryProps {
  children: ReactNode
  fallback: ReactNode
}

class GlobeErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return this.props.fallback
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface NewsGlobeProps {
  regions: NewsRegion[]
  selectedRegionId: string | null
  onSelectRegion: (region: NewsRegion | null) => void
  hoveredRegionId: string | null
  onHoverRegion: (region: NewsRegion | null) => void
  isLoading?: boolean
  className?: string
}

interface CursorState {
  x: number
  y: number
  containerWidth: number
  containerHeight: number
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function NewsGlobe({
  regions,
  selectedRegionId,
  onSelectRegion,
  hoveredRegionId,
  onHoverRegion,
  isLoading = false,
  className,
}: NewsGlobeProps) {
  const webglSupported = useWebGLSupport()
  const containerRef = useRef<HTMLDivElement>(null)
  const [cursor, setCursor] = useState<CursorState | null>(null)

  const hoveredRegion = useMemo(
    () => (hoveredRegionId ? regions.find((r) => r.id === hoveredRegionId) ?? null : null),
    [hoveredRegionId, regions],
  )

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    // Only track for hover-capable pointers (mouse / pen). Touch devices
    // bypass the hover card — they tap to select instead.
    if (e.pointerType === 'touch') return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    setCursor({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      containerWidth: rect.width,
      containerHeight: rect.height,
    })
  }

  const handlePointerLeave = () => {
    setCursor(null)
  }

  const fallbackWithWarning = (showWarning: boolean) => (
    <div className="w-full h-full flex flex-col">
      {showWarning && (
        <div
          className="mx-4 mt-3 px-3 py-1.5 rounded-md border text-sm font-medium"
          style={{
            background: 'var(--warning-soft)',
            color: 'var(--warning)',
            borderColor: 'color-mix(in oklch, var(--warning) 30%, transparent)',
          }}
          role="alert"
        >
          Globe disabled — WebGL unavailable
        </div>
      )}
      <GlobeFallback
        regions={regions}
        selectedRegionId={selectedRegionId}
        onSelectRegion={onSelectRegion}
        hoveredRegionId={hoveredRegionId}
        onHoverRegion={onHoverRegion}
      />
    </div>
  )

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={[
        'relative w-full overflow-hidden rounded-md bg-card border border-border-strong',
        'min-h-[280px] md:h-[640px]',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {!webglSupported ? (
        fallbackWithWarning(true)
      ) : (
        <GlobeErrorBoundary fallback={fallbackWithWarning(true)}>
          {/* Theme-aware atmospheric backdrop — Solar Atlas (light) or
              Stellar Cartography (dark). Renders before the canvas so the
              transparent WebGL viewport reveals it. */}
          <GlobeBackdrop />

          <GlobeCanvas
            regions={regions}
            selectedRegionId={selectedRegionId}
            onSelectRegion={onSelectRegion}
            hoveredRegionId={hoveredRegionId}
            onHoverRegion={onHoverRegion}
            isLoading={isLoading}
          />

          {/* Radial vignette overlay — behind legend/caption. Fades the
              backdrop's edges into the card surround so stars/glow don't
              fight the card border. */}
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{ background: 'radial-gradient(120% 80% at 50% -10%, transparent 0%, var(--bg) 98%)' }}
            aria-hidden="true"
          />

          <GlobeLegend />
          <GlobeHelperCaption />

          {/* Rich hover card — only when a pin is hovered AND we have a
              tracked cursor position (mouse / pen, not touch). */}
          {hoveredRegion && cursor && (
            <RegionHoverCard
              region={hoveredRegion}
              isSelected={hoveredRegion.id === selectedRegionId}
              cursor={cursor}
            />
          )}
        </GlobeErrorBoundary>
      )}
    </div>
  )
}

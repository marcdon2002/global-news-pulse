import { useEffect, useRef, useState, useCallback, useMemo, lazy, Suspense } from 'react'
import * as THREE from 'three'
import { useTheme } from 'next-themes'
import type { NewsRegion } from '@/lib/types'
import { useCountryFeatures, type CountryFeature } from './use-country-features'

// Lazy-import react-globe.gl to avoid SSR / Vite dev-server window-reference errors
const Globe = lazy(() => import('react-globe.gl'))

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ThemeColors {
  marker: string
  markerHover: string
  markerSelected: string
  markerLoading: string
  oceanColor: string
  atmosphereColor: string
  accent: string
}

interface GlobeRef {
  pointOfView: (pov: { lat: number; lng: number; altitude: number }, ms?: number) => void
  controls: () => {
    enableZoom: boolean
    minDistance: number
    maxDistance: number
    autoRotate: boolean
  }
  scene: () => THREE.Scene
  camera: () => THREE.PerspectiveCamera
  renderer: () => THREE.WebGLRenderer
}

// ---------------------------------------------------------------------------
// three-globe constants
// ---------------------------------------------------------------------------
const GLOBE_RADIUS = 100

// Target on-screen diameter (in CSS pixels) for the visible pin head.
const TARGET_HEAD_DIAMETER_PX = 16
const SCALE_MIN = 2
const SCALE_MAX = 22

// ---------------------------------------------------------------------------
// Helpers — color resolution + alpha blending
// ---------------------------------------------------------------------------

function cssVarToHex(varName: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  if (!v) return '#888888'
  try {
    const c = document.createElement('canvas')
    c.width = 1
    c.height = 1
    const ctx = c.getContext('2d')!
    ctx.fillStyle = v
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`
  } catch {
    return '#888888'
  }
}

function resolveThemeColors(): ThemeColors {
  return {
    marker:          cssVarToHex('--marker'),
    markerHover:     cssVarToHex('--marker-hover'),
    markerSelected:  cssVarToHex('--marker-selected'),
    markerLoading:   cssVarToHex('--marker-loading'),
    oceanColor:      cssVarToHex('--globe-ocean'),
    atmosphereColor: cssVarToHex('--accent'),
    accent:          cssVarToHex('--accent'),
  }
}

function rgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16) || 0
  const g = parseInt(hex.slice(3, 5), 16) || 0
  const b = parseInt(hex.slice(5, 7), 16) || 0
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// ---------------------------------------------------------------------------
// Pin geometry — module-level, shared.
//
//                     ●●●  round head (sphere)
//                    ● ● ●
//                     ●●●
//                      |
//                      |   tapered stem
//                      |
//                      ●     apex on globe surface (= group local origin)
//
// Local origin at apex; pin grows along local +Z. The host group is placed
// at the lat/lng surface point and oriented via lookAt(origin) — that aligns
// local +Z with the radial outward direction.
// ---------------------------------------------------------------------------

const PIN_HEAD_R = 1.4
const STEM_TOP_R = 0.55
const STEM_H = 2.4
const HEAD_OVERLAP = 0.55

const stemGeomPin = new THREE.CylinderGeometry(STEM_TOP_R, 0, STEM_H, 24)
stemGeomPin.rotateX(Math.PI / 2)
stemGeomPin.translate(0, 0, STEM_H / 2)

const headGeomPin = new THREE.SphereGeometry(PIN_HEAD_R, 24, 18)
headGeomPin.translate(0, 0, STEM_H + PIN_HEAD_R - HEAD_OVERLAP)

// Generous invisible hit-test sphere — receives raycasts only.
const HIT_RADIUS = 4.5
const HIT_CENTER_Z = STEM_H + 0.5
const hitGeomPin = new THREE.SphereGeometry(HIT_RADIUS, 12, 8)
hitGeomPin.translate(0, 0, HIT_CENTER_Z)

const hitMaterial = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
  side: THREE.DoubleSide,
})

const PIN_HEAD_DIAMETER_WORLD = 2 * PIN_HEAD_R

// ---------------------------------------------------------------------------
// Pixel-constant scale solver
// ---------------------------------------------------------------------------

function computeScreenConstantScale(globe: GlobeRef): number {
  try {
    const cam = globe.camera()
    if (!cam || !('fov' in cam) || !cam.fov) return 6
    const renderer = globe.renderer()
    const sizeOut = new THREE.Vector2()
    renderer.getSize(sizeOut)
    const viewportH = sizeOut.y
    if (viewportH <= 0) return 6
    const dist = cam.position.length()
    const visibleH = 2 * Math.tan((cam.fov * Math.PI) / 360) * dist
    const worldPerPx = visibleH / viewportH
    const targetWorld = TARGET_HEAD_DIAMETER_PX * worldPerPx
    const raw = targetWorld / PIN_HEAD_DIAMETER_WORLD
    return Math.max(SCALE_MIN, Math.min(SCALE_MAX, raw))
  } catch {
    return 6
  }
}

// ---------------------------------------------------------------------------
// useElementSize
// ---------------------------------------------------------------------------

function useElementSize(ref: React.RefObject<HTMLDivElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width: Math.round(width), height: Math.round(height) })
    })
    ro.observe(el)

    const { width, height } = el.getBoundingClientRect()
    setSize({ width: Math.round(width), height: Math.round(height) })

    return () => ro.disconnect()
  }, [ref])

  return size
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface GlobeCanvasProps {
  regions: NewsRegion[]
  selectedRegionId: string | null
  onSelectRegion: (region: NewsRegion | null) => void
  hoveredRegionId: string | null
  onHoverRegion: (region: NewsRegion | null) => void
  isLoading?: boolean
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function GlobeCanvas({
  regions,
  selectedRegionId,
  onSelectRegion,
  hoveredRegionId,
  onHoverRegion,
  isLoading = false,
}: GlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<GlobeRef | undefined>(undefined)
  const { width, height } = useElementSize(containerRef)

  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme !== 'light'

  // ---- Theme colors --------------------------------------------------------
  const [colors, setColors] = useState<ThemeColors>(() =>
    typeof window !== 'undefined' ? resolveThemeColors() : {
      marker: '#888',
      markerHover: '#aaa',
      markerSelected: '#e55',
      markerLoading: '#ccc',
      oceanColor: '#334',
      atmosphereColor: '#6af',
      accent: '#6af',
    },
  )

  useEffect(() => {
    const id = requestAnimationFrame(() => setColors(resolveThemeColors()))
    return () => cancelAnimationFrame(id)
  }, [resolvedTheme])

  // ---- Globe material (matte) + textures ---------------------------------
  const dayTextureRef = useRef<THREE.Texture | null>(null)
  const nightTextureRef = useRef<THREE.Texture | null>(null)
  const bumpTextureRef = useRef<THREE.Texture | null>(null)

  const globeMaterialRef = useRef<THREE.MeshLambertMaterial | null>(null)
  if (!globeMaterialRef.current) {
    globeMaterialRef.current = new THREE.MeshLambertMaterial({ color: '#ffffff' })
  }
  const globeMaterial = globeMaterialRef.current

  useEffect(() => {
    const loader = new THREE.TextureLoader()
    loader.crossOrigin = 'anonymous'
    const NIGHT = 'https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg'
    const DAY = 'https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg'
    const BUMP = 'https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-topology.png'

    loader.load(NIGHT, (tex) => {
      nightTextureRef.current = tex
      if (isDark && globeMaterialRef.current) {
        globeMaterialRef.current.map = tex
        globeMaterialRef.current.needsUpdate = true
      }
    })
    loader.load(DAY, (tex) => {
      dayTextureRef.current = tex
      if (!isDark && globeMaterialRef.current) {
        globeMaterialRef.current.map = tex
        globeMaterialRef.current.needsUpdate = true
      }
    })
    loader.load(BUMP, (tex) => {
      bumpTextureRef.current = tex
      if (globeMaterialRef.current) {
        globeMaterialRef.current.bumpMap = tex
        globeMaterialRef.current.bumpScale = 2
        globeMaterialRef.current.needsUpdate = true
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const m = globeMaterialRef.current
    if (!m) return
    const next = isDark ? nightTextureRef.current : dayTextureRef.current
    if (next) {
      m.map = next
      m.needsUpdate = true
    }
  }, [isDark])

  const atmosphereAltitude = isDark ? 0.18 : 0.12

  // ---- Camera-driven pin scale (pixel-constant) ---------------------------
  const cameraScaleRef = useRef(6)

  // ---- Controls ------------------------------------------------------------
  const handleGlobeReady = useCallback(() => {
    const globe = globeRef.current
    if (!globe) return
    const ctrl = globe.controls()
    ctrl.enableZoom = true
    ctrl.minDistance = 180
    ctrl.maxDistance = 600
    ctrl.autoRotate = false
    globe.pointOfView({ lat: 20, lng: 10, altitude: 2.4 }, 0)
    cameraScaleRef.current = computeScreenConstantScale(globe)
  }, [])

  // ---- Fly to selected ----------------------------------------------------
  useEffect(() => {
    if (!selectedRegionId || !globeRef.current) return
    const region = regions.find((r) => r.id === selectedRegionId)
    if (!region) return
    globeRef.current.pointOfView({ lat: region.lat, lng: region.lng, altitude: 1.6 }, 900)
  }, [selectedRegionId, regions])

  // ---- RAF: keep pin world-size locked to a constant pixel size -----------
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const globe = globeRef.current
      if (globe) {
        const next = computeScreenConstantScale(globe)
        cameraScaleRef.current = next
        const scene = globe.scene()
        scene.traverse((obj) => {
          const stateScale = obj.userData?.stateScale as number | undefined
          if (typeof stateScale === 'number') {
            obj.scale.setScalar(stateScale * next)
          }
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // ---- Pin builder + per-render updater -----------------------------------
  // Pure click-anchor now: stem + head + invisible hit. Surface affordance
  // (the "where can I click") lives on the polygon layer.
  const buildPin = useCallback((): THREE.Object3D => {
    const visibleMaterial = new THREE.MeshLambertMaterial({
      color: '#888',
      emissive: '#000',
      emissiveIntensity: 0,
    })
    const stem = new THREE.Mesh(stemGeomPin, visibleMaterial)
    const head = new THREE.Mesh(headGeomPin, visibleMaterial)
    const hit = new THREE.Mesh(hitGeomPin, hitMaterial)

    const group = new THREE.Group()
    group.add(stem, head, hit)
    group.userData.pinMaterial = visibleMaterial
    group.userData.isPin = true
    group.userData.stateScale = 1
    return group
  }, [])

  const updatePin = useCallback(
    (obj: THREE.Object3D, d: object) => {
      const region = d as NewsRegion
      const group = obj as THREE.Group
      const pinMat = group.userData.pinMaterial as THREE.MeshLambertMaterial | undefined
      if (!pinMat) return

      const isSelected = region.id === selectedRegionId
      const isHovered = region.id === hoveredRegionId

      let pinColor: string
      let nextScale: number
      let nextEmissive: number
      let altitude = 0

      if (isSelected) {
        pinColor = isLoading ? colors.markerLoading : colors.markerSelected
        nextScale = 1.32
        nextEmissive = 0.22
        altitude = 0.005
      } else if (isHovered) {
        pinColor = colors.markerHover
        nextScale = 1.16
        nextEmissive = 0.14
      } else {
        pinColor = colors.marker
        nextScale = 1.0
        nextEmissive = 0.08
      }

      pinMat.color.set(pinColor)
      pinMat.emissive.set(pinColor)
      pinMat.emissiveIntensity = nextEmissive

      // Position on sphere + radial orientation.
      const phi = ((90 - region.lat) * Math.PI) / 180
      const theta = ((90 - region.lng) * Math.PI) / 180
      const r = GLOBE_RADIUS * (1 + altitude)
      const sinPhi = Math.sin(phi)
      group.position.set(
        r * sinPhi * Math.cos(theta),
        r * Math.cos(phi),
        r * sinPhi * Math.sin(theta),
      )
      group.lookAt(0, 0, 0)

      group.userData.stateScale = nextScale
      group.scale.setScalar(nextScale * cameraScaleRef.current)
    },
    [selectedRegionId, hoveredRegionId, isLoading, colors],
  )

  // World is selected exclusively via the country list — never via the
  // globe. We exclude it from the pin layer (no Africa marker) and never
  // synthesise a "hover empty space → World" card. Clicking empty ocean is
  // a no-op.
  const pinRegions = useMemo(() => regions.filter((r) => r.id !== 'world'), [regions])

  const handleLayerClick = useCallback(
    (obj: object) => {
      onSelectRegion(obj as NewsRegion)
    },
    [onSelectRegion],
  )

  const handleLayerHover = useCallback(
    (obj: object | null) => {
      onHoverRegion(obj ? (obj as NewsRegion) : null)
    },
    [onHoverRegion],
  )

  const layerLabel = useCallback(() => '', [])

  // ---- Country polygons — surface affordance ------------------------------
  // Loads Natural Earth GeoJSON once and filters to the 30 polygons that
  // back our 27 regions (Middle East spans 5 sovereign countries).
  const countryFeatures = useCountryFeatures(regions)

  // Idle stays nearly flush with the surface (just enough to avoid z-fighting
  // with the Earth texture) — visibility comes from the cap fill + outline,
  // not from 3D wall thickness. Hover/Selected get progressively more lift
  // and side-wall opacity so the focused state is unmistakable.
  const polygonAltitude = useCallback(
    (d: object) => {
      const f = d as CountryFeature
      if (f.__regionId === selectedRegionId) return 0.022
      if (f.__regionId === hoveredRegionId) return 0.012
      return 0.004
    },
    [selectedRegionId, hoveredRegionId],
  )

  const polygonCapColor = useCallback(
    (d: object) => {
      const f = d as CountryFeature
      if (f.__regionId === selectedRegionId) {
        return rgba(isLoading ? colors.markerLoading : colors.markerSelected, 0.38)
      }
      if (f.__regionId === hoveredRegionId) {
        return rgba(colors.markerHover, 0.28)
      }
      return rgba(colors.marker, 0.18)
    },
    [selectedRegionId, hoveredRegionId, isLoading, colors],
  )

  // Side walls — kept very faint at idle (just a hint of depth, no plateau
  // feel). They scale up substantially when a region is hovered or selected.
  const polygonSideColor = useCallback(
    (d: object) => {
      const f = d as CountryFeature
      if (f.__regionId === selectedRegionId) {
        return rgba(isLoading ? colors.markerLoading : colors.markerSelected, 0.75)
      }
      if (f.__regionId === hoveredRegionId) {
        return rgba(colors.markerHover, 0.5)
      }
      return rgba(colors.marker, 0.18)
    },
    [selectedRegionId, hoveredRegionId, isLoading, colors],
  )

  // Stroke — the crisp 1-px perimeter line. Carries the bulk of the idle
  // affordance now that the side walls are dialled back.
  const polygonStrokeColor = useCallback(
    (d: object) => {
      const f = d as CountryFeature
      if (f.__regionId === selectedRegionId) {
        return rgba(isLoading ? colors.markerLoading : colors.markerSelected, 0.95)
      }
      if (f.__regionId === hoveredRegionId) {
        return rgba(colors.markerHover, 0.92)
      }
      return rgba(colors.marker, 0.85)
    },
    [selectedRegionId, hoveredRegionId, isLoading, colors],
  )

  const polygonLabel = useCallback(() => '', [])

  const handlePolygonClick = useCallback(
    (d: object) => {
      const f = d as CountryFeature
      const region = regions.find((r) => r.id === f.__regionId)
      if (region) onSelectRegion(region)
    },
    [regions, onSelectRegion],
  )

  const handlePolygonHover = useCallback(
    (d: object | null) => {
      if (!d) {
        onHoverRegion(null)
        return
      }
      const f = d as CountryFeature
      const region = regions.find((r) => r.id === f.__regionId) ?? null
      onHoverRegion(region)
    },
    [regions, onHoverRegion],
  )

  // ---- Selected-pin sonar pulse -------------------------------------------
  // Two concentric rings with slightly different speeds + repeat periods so
  // they drift in/out of phase organically — gives the polished "sonar ping"
  // feel rather than a single robotic ripple. Ring colour is an interpolator
  // that fades opacity ease-out as the ring propagates outward (no hard
  // edge when the ring hits maxRadius).
  type RingDatum = {
    lat: number
    lng: number
    maxR: number
    speed: number
    period: number
  }
  const ringsData = useMemo<RingDatum[]>(() => {
    if (!selectedRegionId) return []
    const r = regions.find((x) => x.id === selectedRegionId)
    if (!r) return []
    return [
      { lat: r.lat, lng: r.lng, maxR: 5.5, speed: 3.4, period: 1700 },
      { lat: r.lat, lng: r.lng, maxR: 3.4, speed: 2.6, period: 1150 },
    ]
  }, [selectedRegionId, regions])

  const ringColorFn = useCallback(() => {
    const baseHex = isLoading ? colors.markerLoading : colors.markerSelected
    const r = parseInt(baseHex.slice(1, 3), 16) || 220
    const g = parseInt(baseHex.slice(3, 5), 16) || 80
    const b = parseInt(baseHex.slice(5, 7), 16) || 80
    // t goes from 0 (innermost) to 1 (outermost). Ease-out so the ring fades
    // before it reaches maxRadius — no harsh tail-cut.
    return (t: number) => {
      const fade = Math.pow(1 - t, 1.8)
      return `rgba(${r}, ${g}, ${b}, ${fade.toFixed(3)})`
    }
  }, [isLoading, colors])

  return (
    <div ref={containerRef} className="w-full h-full">
      {width > 0 && height > 0 && (
        <Suspense fallback={null}>
          <Globe
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ref={globeRef as any}
            width={width}
            height={height}
            backgroundColor="rgba(0,0,0,0)"
            globeMaterial={globeMaterial}
            showAtmosphere={true}
            atmosphereColor={colors.atmosphereColor}
            atmosphereAltitude={atmosphereAltitude}

            /* ── Country polygons — soft surface affordance ── */
            polygonsData={countryFeatures}
            polygonAltitude={polygonAltitude}
            polygonCapColor={polygonCapColor}
            polygonSideColor={polygonSideColor}
            polygonStrokeColor={polygonStrokeColor}
            polygonLabel={polygonLabel}
            polygonsTransitionDuration={250}
            onPolygonClick={handlePolygonClick}
            onPolygonHover={handlePolygonHover}

            /* ── Custom 3D pins ── */
            customLayerData={pinRegions}
            customThreeObject={buildPin}
            customThreeObjectUpdate={updatePin}
            customLayerLabel={layerLabel}
            onCustomLayerClick={handleLayerClick}
            onCustomLayerHover={handleLayerHover}

            /* ── Selected-pin sonar pulse ── */
            ringsData={ringsData}
            ringLat={(d: object) => (d as RingDatum).lat}
            ringLng={(d: object) => (d as RingDatum).lng}
            ringAltitude={0.012}
            ringColor={ringColorFn}
            ringMaxRadius={(d: object) => (d as RingDatum).maxR}
            ringPropagationSpeed={(d: object) => (d as RingDatum).speed}
            ringRepeatPeriod={(d: object) => (d as RingDatum).period}
            ringResolution={96}

            onGlobeReady={handleGlobeReady}
          />
        </Suspense>
      )}
    </div>
  )
}

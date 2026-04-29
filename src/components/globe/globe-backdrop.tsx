import { useMemo } from 'react'
import { useTheme } from 'next-themes'

// Inline keyframes — scoped via the rendered <style> tag.
const BACKDROP_STYLES = `
  @keyframes gnp-star-twinkle {
    0%, 100% { opacity: var(--gnp-min, 0.35); transform: scale(0.9); }
    50%      { opacity: var(--gnp-max, 1);    transform: scale(1.15); }
  }
`

interface StarSpec {
  x: number // %
  y: number // %
  r: number // px
  opacity: number
  twinkle: boolean
  cycleS: number // seconds
  delayS: number
}

function buildStars(): StarSpec[] {
  const out: StarSpec[] = []

  // Distant stars — many, small, dim, static. Provides texture without noise.
  for (let i = 0; i < 90; i++) {
    out.push({
      x: Math.random() * 100,
      y: Math.random() * 100,
      r: 0.6 + Math.random() * 0.4,
      opacity: 0.18 + Math.random() * 0.32,
      twinkle: false,
      cycleS: 0,
      delayS: 0,
    })
  }

  // Mid stars — fewer, larger, brighter, ~half twinkle.
  for (let i = 0; i < 28; i++) {
    const twinkle = Math.random() < 0.45
    out.push({
      x: Math.random() * 100,
      y: Math.random() * 100,
      r: 1 + Math.random() * 0.8,
      opacity: 0.5 + Math.random() * 0.3,
      twinkle,
      cycleS: 3 + Math.random() * 2.5,
      delayS: Math.random() * 4,
    })
  }

  // Anchor stars — handful of bright twinklers that catch the eye.
  for (let i = 0; i < 6; i++) {
    out.push({
      x: 12 + Math.random() * 76, // keep away from extreme edges (vignette)
      y: 12 + Math.random() * 76,
      r: 1.8 + Math.random() * 0.7,
      opacity: 0.85,
      twinkle: true,
      cycleS: 4 + Math.random() * 3,
      delayS: Math.random() * 5,
    })
  }

  return out
}

export function GlobeBackdrop() {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme !== 'light'

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <style>{BACKDROP_STYLES}</style>
      {isDark ? <StellarBackdrop /> : <SolarBackdrop />}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dark — Stellar Cartography
// ---------------------------------------------------------------------------

function StellarBackdrop() {
  // Stars regenerate on theme switch — the brief reshuffle is invisible
  // because it happens during the dark/light transition itself.
  const stars = useMemo(buildStars, [])

  return (
    <>
      {/* Deep-space colour wash — two off-axis radials suggest depth. */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 80% 70% at 75% 22%, oklch(0.32 0.085 285 / 0.40) 0%, transparent 55%),
            radial-gradient(ellipse 90% 75% at 18% 82%, oklch(0.27 0.07 220 / 0.32) 0%, transparent 60%)
          `,
        }}
      />

      {/* Subtle Milky-Way band sweeping diagonally. */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(115deg, transparent 0%, transparent 28%, oklch(0.46 0.06 240 / 0.16) 50%, transparent 72%, transparent 100%)`,
        }}
      />

      {/* Star layer */}
      <div className="absolute inset-0">
        {stars.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: `${s.r}px`,
              height: `${s.r}px`,
              opacity: s.opacity,
              boxShadow: s.r > 1.4 ? `0 0 ${s.r * 2.4}px rgba(255,255,255,0.65)` : undefined,
              transform: 'translate(-50%, -50%)',
              willChange: s.twinkle ? 'opacity, transform' : undefined,
              animation: s.twinkle
                ? `gnp-star-twinkle ${s.cycleS}s ease-in-out ${s.delayS}s infinite`
                : undefined,
              ['--gnp-min' as string]: `${s.opacity * 0.45}`,
              ['--gnp-max' as string]: `${Math.min(1, s.opacity + 0.18)}`,
            }}
          />
        ))}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------
// Light — Solar Atlas
// ---------------------------------------------------------------------------

function SolarBackdrop() {
  return (
    <>
      {/* Three layered radial gradients — soft sun glow upper-left, atmospheric
          warmth lower-right, faint sky-blue ambient upper-right. */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(circle 360px at 16% 16%, oklch(0.97 0.13 85 / 0.55) 0%, oklch(0.95 0.07 80 / 0.28) 28%, transparent 56%),
            radial-gradient(ellipse 680px 500px at 84% 88%, oklch(0.93 0.05 65 / 0.42) 0%, transparent 56%),
            radial-gradient(ellipse 520px 400px at 82% 14%, oklch(0.92 0.035 220 / 0.28) 0%, transparent 56%)
          `,
        }}
      />

      {/* Concentric sun rays — extremely subtle, conic-gradient sweep. */}
      <div
        className="absolute"
        style={{
          left: '16%',
          top: '16%',
          width: '480px',
          height: '480px',
          transform: 'translate(-50%, -50%)',
          background:
            'conic-gradient(from 0deg, oklch(0.96 0.10 80 / 0.18) 0deg, transparent 24deg, transparent 60deg, oklch(0.96 0.10 80 / 0.14) 84deg, transparent 110deg, transparent 165deg, oklch(0.96 0.10 80 / 0.16) 196deg, transparent 220deg, transparent 280deg, oklch(0.96 0.10 80 / 0.12) 304deg, transparent 332deg)',
          filter: 'blur(28px)',
          opacity: 0.7,
        }}
      />

      {/* Sun core — small luminous disc */}
      <div
        className="absolute"
        style={{
          left: '16%',
          top: '16%',
          width: '90px',
          height: '90px',
          transform: 'translate(-50%, -50%)',
          background:
            'radial-gradient(circle, oklch(0.99 0.08 85 / 0.95) 0%, oklch(0.97 0.12 82 / 0.55) 35%, transparent 70%)',
          filter: 'blur(2px)',
        }}
      />
    </>
  )
}

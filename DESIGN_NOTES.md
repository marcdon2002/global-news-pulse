# Global News Pulse — DESIGN_NOTES.md

This file is the implementation contract derived from the Claude Design handoff originally exported into `.design-handoff/global-news-pulse-demo/` (gitignored). It defines tokens, layout, component patterns, and state visuals **only**. It contains no runtime data — no article titles, domains, KPI values, country/language counts, tone numbers, chart points, selected topic, or selected region. All visible runtime data must come from real GDELT API responses.

The design names theme classes `theme-light` / `theme-dark` and CSS variables. The implementation should expose them via Tailwind v4's `@theme inline { … }` block in `src/index.css` and map `next-themes`'s `class` attribute (`light` / `dark`) so that toggling sets the same token block. Use `:root.dark` and `:root` (or `:root.light`) selectors when wiring tokens for next-themes — keep variable names identical to the handoff.

---

## 1. Color tokens (verbatim from `styles/tokens.css`)

Every token is defined for **both themes**. Never hard-code a color that only resolves in one theme. Always reference these tokens via Tailwind's `@theme` mappings (e.g. `bg-bg`, `text-fg`, `text-fg-muted`, `border-border`, `bg-card`, `text-card-fg`, `bg-primary`, etc.) or via raw `var(--token)` inside CSS.

### Light (`.theme-light` / next-themes class `light`)
```css
--bg:               oklch(0.985 0.003 240);
--bg-elevated:      oklch(1.000 0.000 0);
--fg:               oklch(0.20  0.012 240);
--fg-muted:         oklch(0.45  0.010 240);
--fg-subtle:        oklch(0.62  0.008 240);
--card:             oklch(1.000 0.000 0);
--card-fg:          oklch(0.20  0.012 240);
--muted:            oklch(0.965 0.004 240);
--muted-fg:         oklch(0.48  0.010 240);
--popover:          oklch(1.000 0.000 0);
--popover-fg:       oklch(0.20  0.012 240);
--border:           oklch(0.91  0.005 240);
--border-strong:    oklch(0.84  0.008 240);
--input:            oklch(0.93  0.005 240);
--ring:             oklch(0.55  0.16  230);
--primary:          oklch(0.50  0.16  230);
--primary-fg:       oklch(0.99  0.000 0);
--primary-hover:    oklch(0.45  0.17  230);
--secondary:        oklch(0.95  0.006 240);
--secondary-fg:     oklch(0.25  0.012 240);
--accent:           oklch(0.72  0.14  220);
--accent-soft:      oklch(0.93  0.04  220);
--accent-fg:        oklch(0.20  0.10  230);
--destructive:      oklch(0.55  0.20  25);
--destructive-soft: oklch(0.95  0.04  25);
--warning:          oklch(0.70  0.15  75);
--warning-soft:     oklch(0.95  0.05  75);
--success:          oklch(0.58  0.13  150);
--success-soft:     oklch(0.93  0.05  150);
--chart-1: oklch(0.55 0.16 230);
--chart-2: oklch(0.65 0.14 195);
--chart-3: oklch(0.62 0.15 280);
--chart-4: oklch(0.68 0.13 165);
--chart-5: oklch(0.70 0.13 85);
--marker:          oklch(0.65 0.14 220);
--marker-hover:    oklch(0.55 0.18 220);
--marker-selected: oklch(0.50 0.20 30);
--marker-loading:  oklch(0.78 0.05 220);
--marker-glow:     oklch(0.70 0.18 220 / 0.4);
--globe-ocean:     oklch(0.94 0.01 220);
--globe-land:      oklch(0.88 0.015 220);
--globe-grid:      oklch(0.84 0.02 220 / 0.6);
--globe-arc:       oklch(0.55 0.18 220);
--tone-neg:        oklch(0.58 0.18 25);
--tone-neu:        oklch(0.65 0.02 240);
--tone-pos:        oklch(0.58 0.13 150);
--skeleton:        oklch(0.93 0.004 240);
--skeleton-shine:  oklch(0.97 0.004 240);
--shadow-xs: 0 1px 0 oklch(0.20 0.012 240 / 0.04);
--shadow-sm: 0 1px 2px oklch(0.20 0.012 240 / 0.05);
```

### Dark (`.theme-dark` / next-themes class `dark`, default)
```css
--bg:               oklch(0.155 0.012 240);
--bg-elevated:      oklch(0.195 0.014 240);
--fg:               oklch(0.96  0.004 240);
--fg-muted:         oklch(0.72  0.010 240);
--fg-subtle:        oklch(0.55  0.012 240);
--card:             oklch(0.195 0.014 240);
--card-fg:          oklch(0.96  0.004 240);
--muted:            oklch(0.225 0.014 240);
--muted-fg:         oklch(0.68  0.010 240);
--popover:          oklch(0.215 0.014 240);
--popover-fg:       oklch(0.96  0.004 240);
--border:           oklch(0.27  0.014 240);
--border-strong:    oklch(0.34  0.014 240);
--input:            oklch(0.24  0.014 240);
--ring:             oklch(0.72  0.14  220);
--primary:          oklch(0.72  0.14  220);
--primary-fg:       oklch(0.14  0.012 240);
--primary-hover:    oklch(0.78  0.14  220);
--secondary:        oklch(0.24  0.014 240);
--secondary-fg:     oklch(0.92  0.006 240);
--accent:           oklch(0.72  0.14  220);
--accent-soft:      oklch(0.30  0.06  220);
--accent-fg:        oklch(0.92  0.04  220);
--destructive:      oklch(0.65  0.18  25);
--destructive-soft: oklch(0.30  0.08  25);
--warning:          oklch(0.78  0.14  75);
--warning-soft:     oklch(0.30  0.07  75);
--success:          oklch(0.70  0.13  150);
--success-soft:     oklch(0.27  0.06  150);
--chart-1: oklch(0.72 0.14 220);
--chart-2: oklch(0.78 0.13 195);
--chart-3: oklch(0.70 0.15 280);
--chart-4: oklch(0.74 0.12 165);
--chart-5: oklch(0.78 0.13 85);
--marker:          oklch(0.78 0.14 220);
--marker-hover:    oklch(0.85 0.14 220);
--marker-selected: oklch(0.72 0.20 30);
--marker-loading:  oklch(0.50 0.06 220);
--marker-glow:     oklch(0.72 0.20 220 / 0.5);
--globe-ocean:     oklch(0.18 0.022 235);
--globe-land:      oklch(0.26 0.020 230);
--globe-grid:      oklch(0.40 0.04 220 / 0.35);
--globe-arc:       oklch(0.78 0.14 220);
--tone-neg:        oklch(0.68 0.18 25);
--tone-neu:        oklch(0.72 0.012 240);
--tone-pos:        oklch(0.70 0.13 150);
--skeleton:        oklch(0.24 0.014 240);
--skeleton-shine:  oklch(0.30 0.014 240);
--shadow-xs: 0 1px 0 oklch(0 0 0 / 0.30);
--shadow-sm: 0 1px 2px oklch(0 0 0 / 0.40);
```

**Implementation tweak (post-QA, both themes):** `--border` was strengthened (light 0.88, dark 0.32) and `--border-strong` (light 0.80, dark 0.40); dark `--card` lifted to 0.21 for clearer elevation. The token names and roles are unchanged.

### Token usage cheat sheet
| Surface / element | Token |
|---|---|
| Page background | `--bg` |
| Card / KPI / chart card | `--card`, border `--border` |
| Header / popover lift | `--bg-elevated` |
| Primary text | `--fg` |
| Body / secondary text | `--fg-muted` |
| Tertiary / eyebrow / placeholder | `--fg-subtle` |
| Default border | `--border`; inputs / popovers `--border-strong` |
| Focus ring | `--ring` (2 px ring, see `gnp-focusable`) |
| CTA button | `--primary` / `--primary-fg` / `--primary-hover` |
| Selected state badge background | `--accent-soft` with text `--accent-fg` |
| Live / "GDELT recent data" badge | `--success-soft` text `--success` |
| Error state text/border | `--destructive` and `--destructive-soft` background |
| Chart series 1–5 | `--chart-1` … `--chart-5` |
| Globe markers (idle/hover/selected/loading) | `--marker` / `--marker-hover` / `--marker-selected` / `--marker-loading`; halo `--marker-glow` |
| Globe ocean / land / grid / arcs | `--globe-ocean` / `--globe-land` / `--globe-grid` / `--globe-arc` |
| Tone (timeline aggregate; never per-article unless API gives it) | `--tone-pos` / `--tone-neu` / `--tone-neg` |
| Skeleton | `--skeleton` + sweep to `--skeleton-shine` |

---

## 2. Typography

- **Sans (UI):** `Inter` 400/500/600/700, `letter-spacing: -0.01em`, `font-feature-settings: 'cv11','ss01'`. `--font-sans`.
- **Mono (numerics, code, eyebrow):** `JetBrains Mono` 400/500/600 with `font-variant-numeric: tabular-nums`. `--font-mono`. **All KPI values, table numbers, timestamps, source domains use mono/tabular.**
- Font import: `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');` in `src/index.css`.

### Type scale
| Token | Size / weight | Usage |
|---|---|---|
| Display | 24 px / 600 | KPI value |
| Heading | 18 px / 600 | Page heads |
| Card title | 14 px / 600 | Card subtitle/title |
| Body | 13 px / 500 | Article rows, table cells |
| Meta | 12 px / 400 | Timestamps, captions |
| Eyebrow | 10.5 px / 600 mono uppercase, letter-spacing `0.08em`, color `--fg-subtle` | Card eyebrow |

Base body: 14 px, line-height 1.45, color `--fg`.

---

## 3. Spacing scale (4 px base)

`4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48` (`--space-1` … `--space-12`). Cards: 14–16 px header padding, 16 px body padding. Hero workspace gutters: 16 px desktop, 14 px mobile.

---

## 4. Radius rule

| Token | Px | Usage |
|---|---|---|
| `--radius-sm` | 4 | tone pills, badges |
| `--radius` | 6 | inputs and inner controls |
| `--radius-md` | **8** | **cards, buttons (primary 8 px rule)** |
| `--radius-lg` | 12 | sheets, large popovers |
| `9999` (full) | 999 | switch knob, dot, progress bar |

The 8 px radius is the default: every card, button, and shadcn surface uses 8 px unless explicitly an inner control (6 px) or a small pill/badge (4 px).

### Borders & elevation
- 1 px hairline borders everywhere — `--border` default, `--border-strong` for inputs/popovers.
- Shadows reserved for popovers/sheets only (`--shadow-xs`, `--shadow-sm`). Dashboard chrome uses **no shadows**.

---

## 5. Layout

### Desktop (≥ 1280 px)
```
[ Header                                                            ]
[ Globe card (1fr)                  | RegionPanel (420 px)          ]
[ KPI · KPI · KPI · KPI (4 × equal)                                ]
[ Coverage chart (1fr)              | Tone chart (1fr)              ]
[ Source countries (320) | Languages (320) | Articles table (1fr)   ]
[ Footer                                                            ]
```

### Tablet (≥ 768 px and < 1280 px)
- Hero stays 2-col; RegionPanel narrows to 380 px.
- Source-country and language breakdowns collapse to two columns; Articles table moves below as a full-width row in dense variant.

### Mobile (< 768 px)
- Header keeps logo + recent-data badge + theme toggle + menu trigger.
- Topic input + segmented time range stack below the header.
- Globe shrinks to a 280 px panel; below it, a chip grid of region pills (so regions are reachable without rotating).
- KPI cards in 2 × 2 grid.
- Tabs (Articles / Coverage / Tone) switch the content below.
- Articles render as stacked cards (no table grid).

Implement using Tailwind responsive utilities (`md:`, `lg:`, `xl:`). Globe panel must use CSS aspect ratio / `min-h-[420px]` so it never collapses.

---

## 6. 3D globe panel

Built with **`react-globe.gl` + `three`**.

### Camera & controls
- Initial: `pointOfView({ lat: 20, lng: 10, altitude: 2.4 })`.
- `controls().enableZoom = true; minDistance = 180; maxDistance = 600; autoRotate = false`.
- On region select: `globeRef.current?.pointOfView({ lat, lng, altitude: 1.6 }, 900)`.

### Atmosphere & surface
- `showAtmosphere = true`, `atmosphereColor = var(--accent)`, `atmosphereAltitude = 0.18`.
- Solid `--globe-ocean` material.
- Optional dot grid: a low-density `pointsData` layer at color `var(--fg)` 30 % opacity.

### Markers
- **Use `pointsData={NEWS_REGIONS}` per spec.** Set `pointsMerge={false}` so `onPointClick` and `onPointHover` work reliably.
- `pointLat="lat"`, `pointLng="lng"`, `pointLabel={(d) => d.name}`.
- `pointColor={(d) => selected ? var(--marker-selected) : hovered ? var(--marker-hover) : loading ? var(--marker-loading) : var(--marker)}`.
- `pointAltitude={(d) => selected ? 0.08 : 0.035}`.
- `pointRadius={(d) => selected ? 0.42 : 0.28}`.
- Resolve CSS variables at runtime via `getComputedStyle(document.documentElement).getPropertyValue('--marker')` etc., refreshed on theme change.
- `onPointClick(region)` → set `selectedRegion`, call `pointOfView`, trigger GDELT refresh.
- `onPointHover(region)` → set `hoveredRegion` (nullable).

### Marker visual rules
| State | Color token | Visual |
|---|---|---|
| Idle | `--marker` | small dot, halo `--marker-glow` |
| Hover | `--marker-hover` | dot scales up; tooltip with region name |
| Selected | `--marker-selected` | warm coral, persistent label, larger ring |
| Loading | `--marker-loading` | desaturated dot + animated ring (scale 1 → 3, opacity 1 → 0, 1.4 s loop) |

### Helpers
- Bottom-left popover with caption: `drag rotate · scroll zoom · click region` (`--fg-muted` text, `--bg-elevated` background, hairline border, 8 px radius).
- Top-right legend chip showing the four marker states (color swatch + label).

### WebGL fallback
Detect at mount:
```ts
const canvas = document.createElement('canvas');
const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
const supported = !!gl;
```
If unsupported (or globe init throws), render `<RegionFallbackGrid />` — a 2-col grid of region cards, each card uses `bg-card` border `--border` rounded 8 px, identical select/hover/selected styling, identical select contract, same downstream behavior. Wrap globe canvas in an error boundary to fall back at render-time errors too.

### Globe loading sequence
1. Mount with `pointsData = NEWS_REGIONS`.
2. Fetch GDELT for default `topic = 'artificial intelligence'`, `region = null` (World), `timeRange = '7d'`.
3. While pending: marker for active region in `--marker-loading` with animated ring; KPIs/charts/table show skeletons.
4. On resolve: marker → `--marker-selected` if a region is selected; KPIs / charts / table hydrate.

---

## 7. Component patterns (shadcn/ui mapping)

| Design surface | shadcn primitive | Notes |
|---|---|---|
| Card / KPI / ChartCard | `Card`, `CardHeader`, `CardTitle`, `CardContent` | 8 px radius, hairline border `--border`, no shadow |
| Articles table | `Table`, `TableRow`, `TableCell` | Sticky header bar `bg-muted` + 10.5 px mono uppercase column heads. Columns: **Title, Source domain, Source country, Language, Seen date, Open**. **Never** show word count, domain rank, per-article tone. |
| Recent-data / tone / Selected badge | `Badge` | Variants: default (muted), accent (`accent-soft`/`accent-fg`), recent-data (`success-soft`/`success`), warning, danger |
| Articles tabs | `Tabs` | Underline variant, `border-b-2 border-primary` for active |
| Source-domain initials | `Avatar`, `AvatarFallback` | 24 px, mono initials, derived from `domain` |
| Marker tooltip | `HoverCard` (or `pointLabel`) | Trigger on marker; offset 8 px |
| Article detail | `Sheet` (`side="right"`, `w-[420px]`) | Hero socialimage if present, fields grid (title, domain, source country, language, seen date), open link button |
| ⌘K palette | `CommandDialog` w/ `CommandInput`, `CommandGroup`, `CommandItem`, `CommandShortcut` | Groups: **Topics** (free-text submit), **Regions** (NEWS_REGIONS), **Actions** (Refresh, Toggle theme, Open GDELT source) |
| Region panel article list | `ScrollArea` | Compact list rows, footer "View all" |
| Theme toggle | `Switch` | Pair with `next-themes`, `attribute="class"`, default `dark` |
| Coverage progress / loading | `Progress`, `Skeleton` | 1.4 s shine sweep |
| Header divider | `Separator` | 1 px hairline |
| Buttons | `Button` | Variants: default, secondary, ghost, outline; sizes sm/icon/icon-sm |
| Topic input | `Input` | 32 px height, leading icon, trailing ⌘K kbd |
| Time-range selector | Custom segmented (24 h / 7 d / 30 d) — preferred — or `ToggleGroup` | Active option uses `bg-bg-elevated` + `--shadow-xs` |
| Toasts (recent-data, refresh) | `<Toaster />` (sonner) | `richColors`, follows `theme`, position `bottom-right` |

### Tone indicator
36 × 4 px track centered at zero, fill grows out from center; right-aligned tabular-nums value. Color rule:
- `tone > 0.5` → `--tone-pos`
- `tone < -0.5` → `--tone-neg`
- else → `--tone-neu`

Reuse for the article sheet at full width with `−10 / 0 / +10` mono labels under the bar. **The tone indicator only renders when the value comes from the real `timelinetone` aggregate — label it "Average Tone" or "Aggregate tone (region/topic)", never per-article tone unless the API returns it.**

### Recharts patterns
- **Coverage over time:** `LineChart` + `Area` with vertical gradient `--chart-1` 28 % → 0 %. Stroke 1.75 px. Dot only on x-tick.
- **Tone over time:** `LineChart` with two clipped area fills (positive uses `--tone-pos` gradient, negative uses `--tone-neg` gradient, line is `--fg-muted`).
- `CartesianGrid strokeDasharray="2 3"`, `--border` color.
- Axis ticks render in `JetBrains Mono` 10 px, `--fg-subtle`. Y-axis stays mounted at small widths (use `tickCount` to thin out).
- **Source-country / language breakdowns are horizontal bar lists, not Recharts charts.** Layout: 90 px label / 1 fr bar / 50 px value. Bar uses `--chart-2` (countries) and `--chart-3` (languages) for example differentiation.

---

## 8. State visuals

Every state must be implemented for **both themes**.

### Loading
- Globe: animated marker-loading ring on the active region; centered popover with progress bar (`--primary`) and pulsing `gnp-dot` (`--success`).
- KPI / charts / table: skeleton blocks heights mirror real content.
- Skeleton background: `linear-gradient(90deg, --skeleton 0%, --skeleton-shine 50%, --skeleton 100%)`, 200 % size, 1.4 s linear sweep.

### Empty
- Triggered when GDELT returns `articles: []`.
- Region panel and articles table show: inbox icon (`Inbox` from lucide), headline "No articles in this window", remediation hint ("Try a different topic, region, or time range").
- **No mock fallback. No fake article rows. No imaginary KPIs.**

### API error / rate limit
- Region panel shows `Plug` icon (lucide), "GDELT request failed", `req_id` and `backoff` in mono, "Retry now" button (default Button variant).
- Header "GDELT recent data" badge is unaffected (it represents the data window, not request status).
- Sonner toast announces error and retry.

### Selected region
- Marker → `--marker-selected`.
- Sidebar list highlights the active item (`bg-accent-soft`, `text-accent-fg`).
- Hero badge updates with selected region name.

### Selected topic
- Chip in region-panel filter bar with `×` to clear (uses badge accent variant).

### WebGL unavailable
- Render `RegionFallbackGrid` with same select contract.
- Show a warning badge at the top of the globe card: "Globe disabled — WebGL unavailable". Use `--warning-soft` background, `--warning` text.

### Hover / focus / selected / disabled
- Focus ring on every interactive control: `box-shadow: 0 0 0 2px var(--bg-elevated), 0 0 0 4px var(--ring)` (preserves the inner halo so the ring is visible on cards). Apply via `:focus-visible`.
- Hover: button background shifts `--bg-elevated → --muted`, border shifts `--border → --border-strong`.
- Selected (table row, region item): `bg-accent-soft`, `text-accent-fg`, no extra border.
- Disabled: 60 % opacity, `cursor: not-allowed`, no hover transition.

---

## 9. Theme rules

- next-themes: `<ThemeProvider attribute="class" defaultTheme="dark" enableSystem>`.
- The `dark` / `light` class on `<html>` toggles the token block. Map handoff's `.theme-light` / `.theme-dark` blocks under `:root.light` (or `:root` default light) and `:root.dark`.
- Default theme: **dark** per design hero.
- Header `Switch` calls `setTheme(theme === 'dark' ? 'light' : 'dark')`. Command-palette item "Toggle dark / light" does the same and toasts "Theme: light" / "Theme: dark".
- Globe must re-resolve marker / globe colors via `getComputedStyle` on theme change so that markers and atmosphere flip correctly.
- Recharts gradients reference `var(--chart-N)` so they update without remount; ensure `<defs>` use the variable name.

---

## 10. Contrast notes

Per design handoff verification:
- Dark: `fg / bg` ≈ 13:1, `fg-muted / bg` ≈ 7:1.
- Light: `fg / bg` ≈ 14:1, `fg-muted / bg` ≈ 5.5:1.

Things that are easy to break:
- **Globe marker labels:** `--fg` on a dark globe surface stays high-contrast; on light theme, render labels with `--fg` over `--bg-elevated` background pill (4 px radius, 1 px `--border`). Never raw `--fg-muted` directly on the ocean material — contrast falls apart.
- **Charts:** axis tick text must be `--fg-subtle` not `--fg-muted` against the very subtle grid; check both modes.
- **Badges:** always pair *-soft background with the corresponding solid color text (`--success-soft` + `--success`, `--accent-soft` + `--accent-fg`, etc.). Never reverse them.
- **Disabled buttons:** lower opacity, but ensure label still passes 4.5:1 against the surface.
- **Sheet / dialog / command palette:** background must be `--popover` (not `--bg`) so the lift is visible in light mode; text `--popover-fg`.
- **Skeletons:** the sweep uses `--skeleton-shine`, which is only ~3 % brighter than `--skeleton` — that's intentional. Don't substitute white in dark mode.
- **Globe fallback grid:** same card surface tokens as KPI cards.
- **Focus rings:** the design's double-ring (`--bg-elevated` inner, `--ring` outer) is intentional so focus is visible on cards. Don't replace with a single ring.

---

## 11. Atomic class names from `tokens.css` (reference)

The handoff's `gnp-*` classes (e.g. `.gnp-card`, `.gnp-btn`, `.gnp-seg`, `.gnp-input`, `.gnp-badge`, `.gnp-switch`, `.gnp-skeleton`, `.gnp-eyebrow`, `.gnp-focusable`, `.gnp-h1`, `.gnp-h2`, `.gnp-meta`, `.num`, `.mono`) define the visual fingerprint. Implementation uses shadcn primitives but should match these visuals via Tailwind utilities + CSS variables. The `.mono` and `.num` utilities (`font-variant-numeric: tabular-nums; font-feature-settings: 'tnum'`) should be added globally in `src/index.css` so KPI/table cells can opt in.

---

## 12. Keyboard

- `⌘K` / `Ctrl+K` open palette; `Esc` close.
- `1` / `2` / `3` toggle 24 h / 7 d / 30 d.
- `J` toggle theme.
- `R` refresh.
- All region buttons (globe markers in fallback grid, sidebar list items) are `tabindex="0"` so `Tab` walks them and `Enter` selects.

---

## 13. Accessibility

- Icon-only buttons must have `aria-label`.
- Sheet / dialog use `aria-labelledby`/`aria-describedby` (shadcn provides both via `SheetTitle` / `SheetDescription`).
- Tone bar uses `role="meter"` with `aria-valuemin=-10`, `aria-valuemax=10`, `aria-valuenow={tone}` rounded.
- Skeletons set `aria-busy="true"` on the parent card.
- Live region (`aria-live="polite"`) on the article list root so screen readers announce new article counts after refresh.

---

## 14. Forbidden patterns (per spec)

- No `src/lib/mock-data.ts`. No fake article rows. No fake KPIs.
- No data values, titles, domains, country/language counts, tone, KPI totals, or chart points sourced from the design handoff at runtime — only visual styling.
- No GDELT Cloud, no Authorization headers, no API keys.
- No auto-refresh faster than 60 s.
- No `polygonsData` or large GeoJSON imports for v1.
- No "GDELT live data" wording — use "GDELT recent data".
- No per-article tone, word count, or domain rank in table or sheet unless API returns them; if tone is shown, label it as aggregate from `timelinetone`.

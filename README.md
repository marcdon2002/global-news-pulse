# Global News Pulse

[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-~6.0-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![GDELT](https://img.shields.io/badge/Data-GDELT%202.0-8b5cf6)](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/)

A real-time news intelligence dashboard. Pulls live article volume, sentiment, and source-country breakdowns from the [**GDELT DOC 2.0 API**](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/) and visualises them on an interactive 3D globe with paired timeline and breakdown charts. Topic-, region-, and time-window-filtered.

> No backend. No API key. The browser talks to GDELT's public CORS-enabled endpoint directly.

---

## About this demo

This repository is a **live demo built for an Agentic Coding lecture** to show how a non-trivial frontend project can be produced end-to-end with a coordinated **team of Claude agents** rather than a single chat session.

- **One prompt** — a single high-level brief described the dashboard, the data source, the visual language, and the constraints.
- **Five Claude teammates** — specialised agents (design / data layer / globe / charts / dashboard assembly) ran in parallel against a shared spec, each owning a slice of `src/` and committing into the same tree.
- **Deterministic conventions** — [`CLAUDE.md`](./CLAUDE.md) and [`DESIGN_NOTES.md`](./DESIGN_NOTES.md) were the contract that kept the agents in sync: shared types, design tokens, file ownership boundaries, and a list of forbidden patterns (no mock data, no API keys, no auto-refresh under 60 s).

The point of the demo is not the dashboard itself — it is the **handoff and orchestration pattern**: human-authored conventions, agent-authored implementation, type-safe seams between the slices.

---

## Table of Contents

- [What it Does](#what-it-does)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Scripts](#scripts)
- [Configuration](#configuration)
- [Data Layer](#data-layer)
- [Theming](#theming)
- [Where to Get Help](#where-to-get-help)
- [Contributing](#contributing)

---

## What it Does

| Surface | Content |
| --- | --- |
| **3D Globe** | 27 named regions (`World`, `US`, `DE`, `CN`, `BR`, `MIDDLE-EAST`, …) — drag to rotate, scroll to zoom, click to select |
| **KPI Cards** | Articles returned, average tone, top source country, top language |
| **Coverage Chart** | Article volume per time bucket (`mode=timelinevolraw`, raw integer counts) |
| **Tone Chart** | Aggregate sentiment over time (`mode=timelinetone`, GDELT −10..+10 scale) |
| **Source Country / Language** | Top-N breakdowns derived client-side from the article list |
| **Article Table + Sheet** | Most recent articles, click for full-detail side sheet |
| **Command Palette** | `⌘K` for topic search, region jump, refresh, theme toggle |

Time ranges: `24h` · `7d` · `30d`. Default topic is persisted in `localStorage`. Default theme is **dark** per design spec.

---

## Architecture

The repository is a single-page Vite app with a **layered front-end**:

```
┌────────────────────────────────────────────┐
│ App.tsx — orchestration / state hub        │
├────────────────────────────────────────────┤
│ hooks/use-dashboard-data.ts                │
│   ↳ AbortController + 60s manual throttle  │
├────────────────────────────────────────────┤
│ lib/gdelt.ts — DOC 2.0 client              │
│   ↳ jittered retry, per-request timeout,   │
│     in-memory TTL cache, partial-failure   │
│     resilience via Promise.allSettled      │
├────────────────────────────────────────────┤
│  GDELT DOC 2.0  (artlist · timeline*)      │
└────────────────────────────────────────────┘
```

**Why this shape:**

- **No server.** GDELT serves `Access-Control-Allow-Origin: *` on all DOC 2.0 endpoints, so the dashboard runs as static assets — Vercel, Netlify, or `vite preview` is enough.
- **Three parallel fetches per render** (`artlist`, `timelinevolraw`, `timelinetone`) collected via `Promise.allSettled`. A single mode failing degrades that one card to an `ErrorState` — the rest of the dashboard keeps rendering.
- **Resilient client.** Per-request timeout (`AbortSignal.timeout` × `AbortSignal.any`), jittered exponential backoff for transient `5xx` and network errors, `Retry-After`-aware `429` handling, signal-aware sleeps so a topic switch cancels stale retries.
- **Pinned `optimizeDeps`.** All heavy dynamic deps (`react-globe.gl`, `three`, `recharts`, `@base-ui/react/*`, …) are listed in [`vite.config.ts`](./vite.config.ts) so the first dev start does not trigger a re-optimize that races with the first GDELT fetch.

---

## Tech Stack

| Layer | Library | Notes |
| --- | --- | --- |
| Build | [Vite 8](https://vite.dev) | `@vitejs/plugin-react`, Tailwind plugin |
| UI Runtime | [React 19](https://react.dev) | Hooks-only, no class components |
| Type System | TypeScript ~6.0 | `strict: true` |
| Styling | [Tailwind v4](https://tailwindcss.com) | `@theme inline` design tokens |
| Components | [shadcn/ui](https://ui.shadcn.com) on [`@base-ui/react`](https://base-ui.com) | radix-style primitives, `lucide-react` icons |
| 3D Globe | [`react-globe.gl`](https://github.com/vasturiano/react-globe.gl) + [`three`](https://threejs.org) | lazy-imported to keep first paint fast |
| Charts | [`recharts`](https://recharts.org) | coverage / tone / breakdowns |
| Theme | [`next-themes`](https://github.com/pacocoursey/next-themes) | class-based, dark default |
| Toaster | [`sonner`](https://sonner.emilkowal.ski) | error + activity toasts |
| Command Palette | [`cmdk`](https://cmdk.paco.me) | `⌘K` overlay |

See [`package.json`](./package.json) for exact versions.

---

## Project Structure

```
src/
├─ App.tsx                     # State hub: topic, region, timeRange
├─ main.tsx                    # Entry + ThemeProvider + Toaster
├─ index.css                   # Tailwind v4 + design tokens
├─ components/
│  ├─ ui/                      # shadcn primitives (auto-generated)
│  ├─ dashboard/               # AppShell, Header, KpiCards, ArticlesTable…
│  ├─ globe/                   # NewsGlobe, GlobeCanvas, useCountryFeatures
│  └─ charts/                  # Coverage, Tone, SourceCountry, Language
├─ hooks/
│  ├─ use-dashboard-data.ts    # GDELT data hook with abort + throttle
│  └─ use-webgl-support.ts     # WebGL feature detection
└─ lib/
   ├─ types.ts                 # TS interfaces (single source of truth)
   ├─ regions.ts               # NEWS_REGIONS array (27 entries)
   ├─ gdelt.ts                 # DOC 2.0 client + cache + retry
   └─ utils.ts                 # cn() + formatters
```

Path alias `@/` resolves to `src/` (configured in [`tsconfig.app.json`](./tsconfig.app.json) and [`vite.config.ts`](./vite.config.ts)).

---

## Getting Started

### Prerequisites

- **Node.js ≥ 20** (Vite 8 requires it).
- **npm** (uses the bundled `package-lock.json`).
- A modern browser. WebGL is required for the globe; if absent, `useWebGLSupport` falls back to a textual region list.

### Install & Run

```bash
npm install
npm run dev          # http://localhost:5173
```

### Production Build

```bash
npm run build        # tsc -b && vite build  → dist/
npm run preview      # serve dist/ locally on port 4173
```

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build production bundle |
| `npm run preview` | Serve the built `dist/` folder |
| `npm run lint` | ESLint over the `src/` tree |
| `npx tsc --noEmit` | Type-check only (run before merging) |
| `npx shadcn@latest add <component>` | Add a shadcn primitive into `src/components/ui/` |

---

## Configuration

The dashboard requires **zero configuration** out of the box. Optional knobs:

| Setting | File | Default |
| --- | --- | --- |
| Default time range | [`src/App.tsx`](./src/App.tsx) | `7d` |
| Default theme | [`src/main.tsx`](./src/main.tsx) | `dark` |
| Articles per request | [`src/lib/gdelt.ts`](./src/lib/gdelt.ts) → `maxRecordsFor` | `50 / 100 / 150` |
| Manual refresh throttle | [`src/hooks/use-dashboard-data.ts`](./src/hooks/use-dashboard-data.ts) | `5_000 ms` |
| Dashboard cache TTL | [`src/lib/gdelt.ts`](./src/lib/gdelt.ts) | `60_000 ms` |
| Per-request timeout | [`src/lib/gdelt.ts`](./src/lib/gdelt.ts) | `20_000 ms` |
| Retry budget | [`src/lib/gdelt.ts`](./src/lib/gdelt.ts) → `RETRY_DELAYS_MS` | `[500, 1500, 4000]` ms (±25 % jitter) |

---

## Data Layer

### Endpoints used

The client hits exactly three GDELT DOC 2.0 modes per render:

| Mode | Returns | Purpose |
| --- | --- | --- |
| `mode=artlist` | Article list (URL, title, seendate, domain, language, sourcecountry) | Articles table + client-derived top-N breakdowns |
| `mode=timelinevolraw` | Raw integer article counts per time bucket | Coverage chart |
| `mode=timelinetone` | Average tone per time bucket (−10..+10) | Tone chart |

### Query construction

`buildGdeltQuery()` composes the user topic with the selected region's `gdeltQuery` (e.g. `sourcecountry:US`). With neither, it falls back to a safe **`CATCH_ALL_QUERY`** OR-ing the eight largest source-language pools, which together cover ~95 % of GDELT's monitored volume without biasing toward any country or theme.

### Resilience

| Mechanism | Where |
| --- | --- |
| Per-request timeout | `AbortSignal.timeout(20_000)` composed with caller signal via `AbortSignal.any` |
| Retry on `5xx` / network | Jittered `[500, 1500, 4000]` ms backoff |
| Retry on `429` | Honors `Retry-After` header (capped at 5 s) |
| Abort-aware sleep | Stale retries cancel when topic/region/timeRange changes |
| Non-JSON body sniff | GDELT returns text/html on syntax errors → surfaces first 200 chars in the thrown `Error` |
| Partial failure | `Promise.allSettled` → per-mode `errors` map routed to the matching card |

### Forbidden by project convention

Per [`CLAUDE.md`](./CLAUDE.md):

- No GDELT Cloud endpoints. No Authorization headers. No API keys.
- No mock data fallback.
- No auto-refresh under 60 s.

---

## Theming

Tokens live in [`src/index.css`](./src/index.css) under `:root` (light) and `:root.dark, .dark` (dark). [`next-themes`](https://github.com/pacocoursey/next-themes) toggles the `class` attribute on `<html>`.

Use Tailwind utilities backed by tokens — never hard-code colors:

```tsx
<div className="bg-bg text-fg-muted border border-border-strong">
```

Full token spec, motion ramps, and component states are documented in [`DESIGN_NOTES.md`](./DESIGN_NOTES.md). **Read it before any visual work.**

---

## Where to Get Help

- **GDELT DOC 2.0 API reference** → [GDELT blog](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/)
- **GDELT JSON / JSONP modes** → [JSON Feed announcement](https://blog.gdeltproject.org/gdelt-doc-2-0-api-supports-jsonfeed/)
- **GDELT raw counts** → [TimelineVolRaw announcement](https://blog.gdeltproject.org/gdelt-2-0-api-now-supports-raw-result-counts/)
- **Vite config** → [vite.dev/config](https://vite.dev/config/)
- **shadcn/ui** → [ui.shadcn.com](https://ui.shadcn.com)
- **`react-globe.gl` examples** → [vasturiano/react-globe.gl](https://github.com/vasturiano/react-globe.gl)

---

## Contributing

1. Read [`CLAUDE.md`](./CLAUDE.md) — project conventions, forbidden patterns, peer-dep notes.
2. Read [`DESIGN_NOTES.md`](./DESIGN_NOTES.md) before any visual change.
3. Run `npx tsc --noEmit` before opening a PR.
4. Do **not** hand-edit files in `src/components/ui/` — they're regenerated by the shadcn CLI.

---

## License

No license file is included in this repository. All rights reserved by the maintainer until a `LICENSE` file is added.

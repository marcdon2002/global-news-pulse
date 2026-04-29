# Global News Pulse — CLAUDE.md

Project conventions for all teammates. Read before touching any file.

## Project structure

```
src/
  components/ui/        shadcn primitives (auto-generated, do not hand-edit)
  components/dashboard/ Phase 3 — lead assembles (DO NOT CREATE in Phase 1)
  components/globe/     Phase 3 — globe-panel teammate owns
  components/charts/    Phase 3 — charts teammate owns
  hooks/
    use-dashboard-data.ts   GDELT data hook (foundation-data owns)
    use-webgl-support.ts    WebGL detection (foundation-data owns)
  lib/
    types.ts            TypeScript interfaces (foundation-data owns)
    regions.ts          NEWS_REGIONS array (foundation-data owns)
    gdelt.ts            GDELT API client (foundation-data owns)
    utils.ts            cn() + formatters (foundation-data owns)
  App.tsx               Stub — lead assembles in Phase 3
  main.tsx              Entry point + ThemeProvider + Toaster
  index.css             Tailwind v4 + design tokens
```

## Key commands

```bash
npm run dev          # Vite dev server (http://localhost:5173)
npm run build        # tsc -b && vite build
npx tsc --noEmit     # type-check only (run before marking tasks done)
npx shadcn@latest add <component>   # add new shadcn component
```

## Design tokens

All color, radius, and font tokens are in `src/index.css`.
Full spec is in `DESIGN_NOTES.md` — read it before any visual work.
Use Tailwind utilities: `bg-bg`, `text-fg-muted`, `border-border-strong`, `bg-accent-soft`, etc.
Never hard-code colors — always use token references.

## Forbidden

- `src/lib/mock-data.ts` — DO NOT CREATE. No fake data anywhere.
- `src/components/dashboard/`, `src/components/globe/`, `src/components/charts/` — Phase 3 only.
- No GDELT Cloud endpoints. No Authorization headers. No API keys.
- No auto-refresh faster than 60 seconds.
- No `polygonsData` or large GeoJSON imports in v1.
- No per-article tone in table/sheet unless API returns it.
- No "GDELT live data" wording — use "GDELT recent data".

## Peer-dep notes

- `react-globe.gl@2.37.1`: peerDep `react: "*"` — compatible with React 19.
  No `--legacy-peer-deps` needed.
- `next-themes`: `ThemeProvider attribute="class" defaultTheme="dark" enableSystem`
  in `main.tsx`. Class toggled on `<html>`: `dark` | `light`.
- shadcn/ui: uses Tailwind v4 with `@theme inline`. Base: radix.
  Icon library: `lucide-react`.

## Path alias

`@/` resolves to `src/` (configured in `tsconfig.app.json` and `vite.config.ts`).

## Theme system

next-themes sets `class="dark"` or `class="light"` on `<html>`.
Tokens live in `:root` (light default) and `:root.dark, .dark` (dark).
Default theme is **dark** per design spec.

import type { ReactNode } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

/**
 * AppShell — provides the full responsive page grid.
 *
 * Desktop (≥ 1280px):
 *   row 1: globe (1fr) | regionPanel (420px)
 *   row 2: kpis (4 × equal, full width)
 *   row 3: coverageChart (1fr) | toneChart (1fr)
 *   row 4: sourceCountriesChart (320px) | languagesChart (320px) | articlesTable (1fr)
 *
 * Tablet (≥ 768px, < 1280px):
 *   row 1: globe (1fr) | regionPanel (380px)
 *   row 2: kpis (2 × 2)
 *   row 3: coverageChart (1fr) | toneChart (1fr)
 *   row 4: sourceCountriesChart (1fr) | languagesChart (1fr)
 *   row 5: articlesTable (full width)
 *
 * Mobile (< 768px):
 *   row 1: globe (full width, h-[280px])
 *   row 2: regionPanel chips (full width)
 *   row 3: kpis (2 × 2)
 *   row 4: Tabs (Articles / Coverage / Tone) — charts+table stacked under tabs
 */

export interface AppShellProps {
  globe: ReactNode
  regionPanel: ReactNode
  kpis: ReactNode
  coverageChart: ReactNode
  toneChart: ReactNode
  sourceCountriesChart: ReactNode
  languagesChart: ReactNode
  articlesTable: ReactNode
}

export function AppShell({
  globe,
  regionPanel,
  kpis,
  coverageChart,
  toneChart,
  sourceCountriesChart,
  languagesChart,
  articlesTable,
}: AppShellProps) {
  return (
    <main className="flex flex-col gap-3 p-3 md:p-4 min-h-0">
      <div className="mx-auto w-full max-w-[1440px] flex flex-col gap-3">
        {/* ── Row 1: Globe + Region Panel ─────────────────────────────── */}
        {/*
         * NOTE on chrome ownership:
         *  - <NewsGlobe>     paints its own card (border + bg-card + rounded-md)
         *  - <RegionPanel>   does NOT — its slot wrapper paints chrome
         *  - <KpiCards>      paints chrome per-card
         *  - <ChartCard>     paints its own
         *  - <ArticlesTable> paints its own (desktop) and per-row (mobile)
         * Slot wrappers below are pure layout — they MUST NOT add border / bg / radius.
         */}
        <div className="flex flex-col md:flex-row md:items-stretch md:h-[640px] gap-3">
          {/* Globe — chrome owned by NewsGlobe itself.
              Globe sets the canonical row height via its aspect ratio. */}
          <div className="flex-1 min-w-0 relative md:flex">
            {globe}
          </div>

          {/* Region panel: full width on mobile (chips), sidebar on md+.
              Chrome lives on this wrapper because RegionList renders naked.
              On md+, becomes a flex column with min-h-0 so the inner
              RegionList ScrollArea can size to the globe's height and
              scroll internally instead of growing the card. */}
          <div className="w-full md:w-[380px] xl:w-[420px] flex-shrink-0 rounded-md border border-border bg-card overflow-hidden md:flex md:flex-col md:min-h-0 [&>*]:md:flex-1 [&>*]:md:min-h-0">
            {regionPanel}
          </div>
        </div>

        {/* ── Row 2: KPI Cards (KpiCards owns per-card chrome) ─────────── */}
        <div>
          {kpis}
        </div>

        {/* ── Desktop/Tablet: Charts + Table ────────────────────────────── */}
        {/* Charts row — hidden on mobile (shown in tabs).
            ChartCard owns its own chrome — wrappers stay naked. */}
        <div className="hidden md:grid grid-cols-2 gap-3">
          <div className="min-w-0">
            {coverageChart}
          </div>
          <div className="min-w-0">
            {toneChart}
          </div>
        </div>

        {/* Source breakdowns + articles table — desktop 3-col, tablet 2-col + full */}
        <div className="hidden md:flex flex-col xl:flex-row gap-3">
          {/* Source countries + languages — side by side on xl, stacked on md */}
          <div className="flex flex-col sm:flex-row xl:flex-col gap-3 xl:w-[320px] flex-shrink-0">
            <div className="flex-1 xl:flex-none min-w-0">
              {sourceCountriesChart}
            </div>
            <div className="flex-1 xl:flex-none min-w-0">
              {languagesChart}
            </div>
          </div>

          {/* Articles table — grows to fill remaining space (chrome inside) */}
          <div className="flex-1 min-w-0">
            {articlesTable}
          </div>
        </div>

        {/* ── Mobile: Tabs (Articles / Coverage / Tone) ──────────────── */}
        <div className="md:hidden">
          <Tabs defaultValue="articles" className="gap-0">
            <TabsList
              variant="default"
              className="w-full grid grid-cols-3 h-9 rounded-md mb-3"
            >
              <TabsTrigger value="articles">Articles</TabsTrigger>
              <TabsTrigger value="coverage">Coverage</TabsTrigger>
              <TabsTrigger value="tone">Tone</TabsTrigger>
            </TabsList>

            {/* Articles tab */}
            <TabsContent value="articles">
              {articlesTable}
            </TabsContent>

            {/* Coverage tab */}
            <TabsContent value="coverage">
              <div className="flex flex-col gap-3">
                <div className="min-w-0">{coverageChart}</div>
                <div className="flex flex-col gap-3">
                  <div className="min-w-0">{sourceCountriesChart}</div>
                  <div className="min-w-0">{languagesChart}</div>
                </div>
              </div>
            </TabsContent>

            {/* Tone tab */}
            <TabsContent value="tone">
              <div className="min-w-0">{toneChart}</div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </main>
  )
}

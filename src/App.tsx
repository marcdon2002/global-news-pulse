import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'

import { NEWS_REGIONS } from '@/lib/regions'
import type {
  BreakdownItem,
  GdeltArticle,
  NewsRegion,
  TimeRange,
  TimelinePoint,
  TonePoint,
} from '@/lib/types'
import { useDashboardData } from '@/hooks/use-dashboard-data'

import { NewsGlobe } from '@/components/globe/news-globe'

import { AppShell } from '@/components/dashboard/app-shell'
import { Header } from '@/components/dashboard/header'
import { KpiCards } from '@/components/dashboard/kpi-cards'
import { RegionList } from '@/components/dashboard/region-list'
import { ArticlesTable } from '@/components/dashboard/articles-table'
import { ArticleSheet } from '@/components/dashboard/article-sheet'
import { CommandPalette } from '@/components/dashboard/command-palette'

import { CoverageChart } from '@/components/charts/coverage-chart'
import { ToneChart } from '@/components/charts/tone-chart'
import { SourceCountryChart } from '@/components/charts/source-country-chart'
import { LanguageChart } from '@/components/charts/language-chart'

const DEFAULT_TIME_RANGE: TimeRange = '7d'
const TOPIC_STORAGE_KEY = 'gnp:topic'

const EMPTY_ARTICLES: GdeltArticle[] = []
const EMPTY_TIMELINE: TimelinePoint[] = []
const EMPTY_TONE: TonePoint[] = []
const EMPTY_BREAKDOWN: BreakdownItem[] = []

function readPersistedTopic(): string {
  try {
    return localStorage.getItem(TOPIC_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export default function App() {
  const [topic, setTopic] = useState<string>(readPersistedTopic)
  const [timeRange, setTimeRange] = useState<TimeRange>(DEFAULT_TIME_RANGE)
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null)
  const [selectedArticle, setSelectedArticle] = useState<GdeltArticle | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)

  const selectedRegion = useMemo<NewsRegion | null>(
    () => NEWS_REGIONS.find((r) => r.id === selectedRegionId) ?? null,
    [selectedRegionId],
  )

  const { data, isLoading, isFetching, error, refresh, lastUpdated } = useDashboardData({
    topic,
    region: selectedRegion,
    timeRange,
  })

  const articles = data?.articles ?? EMPTY_ARTICLES
  const coverageTimeline = data?.coverageTimeline ?? EMPTY_TIMELINE
  const toneTimeline = data?.toneTimeline ?? EMPTY_TONE
  const sourceCountries = data?.sourceCountries ?? EMPTY_BREAKDOWN
  const languages = data?.languages ?? EMPTY_BREAKDOWN

  const handleSelectRegion = useCallback((region: NewsRegion | null) => {
    if (!region || region.id === 'world') {
      setSelectedRegionId(null)
      return
    }
    setSelectedRegionId(region.id)
  }, [])

  const handleHoverRegion = useCallback((region: NewsRegion | null) => {
    setHoveredRegionId(region?.id ?? null)
  }, [])

  const handleSelectArticle = useCallback((article: GdeltArticle) => {
    setSelectedArticle(article)
    setSheetOpen(true)
  }, [])

  const handleSheetOpenChange = useCallback((next: boolean) => {
    setSheetOpen(next)
    if (!next) setTimeout(() => setSelectedArticle(null), 200)
  }, [])

  const handleRefresh = useCallback(() => {
    refresh()
    toast.success('Refreshing GDELT data', {
      description: 'Throttled to 60 seconds between manual refreshes.',
    })
  }, [refresh])

  const { theme, setTheme } = useTheme()
  const handleToggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    toast.message(`Theme: ${next}`)
  }, [theme, setTheme])

  const handleSetTopic = useCallback((next: string) => {
    const trimmed = next.trim()
    if (!trimmed) return
    setTopic(trimmed)
    toast.success(`Topic: ${trimmed}`)
  }, [])

  useEffect(() => {
    try {
      if (topic) localStorage.setItem(TOPIC_STORAGE_KEY, topic)
      else localStorage.removeItem(TOPIC_STORAGE_KEY)
    } catch {
      /* localStorage unavailable (private mode, quota) — silently skip */
    }
  }, [topic])

  useEffect(() => {
    if (error) {
      toast.error('GDELT request failed', { description: error })
    }
  }, [error])

  // Per-endpoint error fan-out. buildDashboardData uses Promise.allSettled,
  // so it can succeed for some modes (e.g. timelines) and fail for another
  // (e.g. artlist) on the same render — typically when GDELT rate-limits one
  // of the three parallel requests. Without this, partial failures silently
  // collapsed to "0 articles" in the UI with no feedback. We surface each
  // failed sub-fetch as its own toast and route the per-endpoint error
  // string into the matching card so it can render an ErrorState.
  const articlesError = data?.errors?.articles ?? error
  const coverageError = data?.errors?.coverage ?? error
  const toneError = data?.errors?.tone ?? error

  useEffect(() => {
    if (error) return // global error toast already covers this case
    const partial = data?.errors
    if (!partial) return
    if (partial.articles) {
      toast.error('Could not load articles', { description: partial.articles })
    }
    if (partial.coverage) {
      toast.error('Could not load coverage', { description: partial.coverage })
    }
    if (partial.tone) {
      toast.error('Could not load tone', { description: partial.tone })
    }
  }, [data, error])

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <Header
        topic={topic}
        onTopicChange={handleSetTopic}
        timeRange={timeRange}
        onTimeRangeChange={setTimeRange}
        isLoading={isFetching}
        onRefresh={handleRefresh}
        onOpenCommand={() => setCommandOpen(true)}
        lastUpdated={lastUpdated}
      />

      <AppShell
        globe={
          <NewsGlobe
            regions={NEWS_REGIONS}
            selectedRegionId={selectedRegionId}
            onSelectRegion={handleSelectRegion}
            hoveredRegionId={hoveredRegionId}
            onHoverRegion={handleHoverRegion}
            isLoading={isLoading}
          />
        }
        regionPanel={
          <>
            <div className="hidden md:block h-full">
              <RegionList
                regions={NEWS_REGIONS}
                selectedRegionId={selectedRegionId}
                onSelectRegion={handleSelectRegion}
                variant="list"
              />
            </div>
            <div className="md:hidden">
              <RegionList
                regions={NEWS_REGIONS}
                selectedRegionId={selectedRegionId}
                onSelectRegion={handleSelectRegion}
                variant="chips"
              />
            </div>
          </>
        }
        kpis={<KpiCards data={data} isLoading={isLoading} error={articlesError} />}
        coverageChart={
          <CoverageChart
            data={coverageTimeline}
            isLoading={isLoading}
            error={coverageError}
            onRetry={refresh}
          />
        }
        toneChart={
          <ToneChart
            data={toneTimeline}
            isLoading={isLoading}
            error={toneError}
            onRetry={refresh}
          />
        }
        sourceCountriesChart={
          <SourceCountryChart
            items={sourceCountries}
            isLoading={isLoading}
            error={articlesError}
            onRetry={refresh}
          />
        }
        languagesChart={
          <LanguageChart
            items={languages}
            isLoading={isLoading}
            error={articlesError}
            onRetry={refresh}
          />
        }
        articlesTable={
          <ArticlesTable
            articles={articles}
            isLoading={isLoading}
            error={articlesError}
            timeRange={timeRange}
            onSelectArticle={handleSelectArticle}
            onRetry={refresh}
          />
        }
      />

      <ArticleSheet
        article={selectedArticle}
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
      />

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onSetTopic={handleSetTopic}
        onSelectRegion={handleSelectRegion}
        onRefresh={handleRefresh}
        onToggleTheme={handleToggleTheme}
      />
    </div>
  )
}

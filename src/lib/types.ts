export type TimeRange = '24h' | '7d' | '30d'

export interface NewsRegion {
  id: string
  name: string
  label: string
  lat: number
  lng: number
  gdeltQuery: string
  color?: string
}

export interface GdeltArticle {
  url: string
  url_mobile?: string
  title: string
  seendate: string
  socialimage?: string
  domain: string
  language?: string
  sourcecountry?: string
  tone?: number
}

export interface TimelinePoint {
  date: string
  value: number
}

export interface TonePoint {
  date: string
  tone: number
}

export interface BreakdownItem {
  name: string
  count: number
  percentage: number
}

/**
 * Per-fetch error map. `null` means that fetch succeeded; a string carries
 * the rejection message so the UI can show a targeted toast for partial
 * failures (e.g. articles failed but timelines still rendered).
 */
export interface DashboardFetchErrors {
  articles: string | null
  coverage: string | null
  tone: string | null
}

export interface NewsDashboardData {
  articles: GdeltArticle[]
  coverageTimeline: TimelinePoint[]
  toneTimeline: TonePoint[]
  sourceCountries: BreakdownItem[]
  languages: BreakdownItem[]
  averageTone: number | null
  topSourceCountry: string | null
  topLanguage: string | null
  /**
   * Optional — present whenever buildDashboardData runs. Existing callers
   * that destructure the other fields keep working without changes.
   */
  errors?: DashboardFetchErrors
}

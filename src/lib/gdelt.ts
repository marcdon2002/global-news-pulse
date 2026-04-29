/**
 * GDELT DOC 2.0 API client
 *
 * Endpoint: https://api.gdeltproject.org/api/v2/doc/doc
 *
 * IMPORTANT:
 *   - No Authorization headers, no API keys (DOC 2.0 is public).
 *   - Endpoint serves CORS (Access-Control-Allow-Origin: *), so the browser
 *     can call it directly with format=json — no proxy needed.
 *   - HTTPS is supported (confirmed via the "HTTPS now available" blog post).
 *
 * Forbidden: GDELT Cloud endpoints, polygonsData, mock fallbacks.
 *
 * Docs consulted:
 *   - https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/   (parameter ref)
 *   - https://blog.gdeltproject.org/gdelt-doc-2-0-api-supports-jsonfeed/
 *   - https://blog.gdeltproject.org/gdelt-2-0-api-now-supports-raw-result-counts/
 *   - https://blog.gdeltproject.org/https-now-available-for-selected-gdelt-apis-and-services/
 *
 * Confirmed JSON shapes (live calls 2026-04-28):
 *   - mode=artlist:        { "articles": [{ url, url_mobile, title, seendate,
 *                                           socialimage, domain, language,
 *                                           sourcecountry }] }
 *   - mode=timelinevolraw: { "timeline": [{ series: "Article Volume",
 *                                           data: [{ date, value }] }] }
 *                          (raw integer article counts; we use this instead
 *                          of timelinevol because the dashboard labels the
 *                          chart "Article volume by date" — users expect
 *                          whole numbers, not Volume-Intensity percentages.)
 *   - mode=timelinetone:   { "timeline": [{ series: "Average Tone",
 *                                           data: [{ date, value }] }] }
 *   - mode=timelinesourcecountry / timelinelang:
 *                          Returns ONE pre-selected country/language series,
 *                          NOT a multi-series breakdown — so it is NOT useful
 *                          for our top-N breakdown UI. We keep client-side
 *                          derivation from the article list (deriveBreakdowns).
 *
 * Error-body quirk:
 *   GDELT returns HTTP 200 with Content-Type: text/html and a plain-text body
 *   (e.g. "One or more of your parenthetical clauses had an error in it.")
 *   when the query has a syntax error. We detect non-JSON bodies and surface
 *   the first 200 chars in the thrown Error for cleaner debugging.
 */

import type {
  GdeltArticle,
  NewsRegion,
  TimeRange,
  TimelinePoint,
  TonePoint,
  BreakdownItem,
  NewsDashboardData,
} from './types'

export const GDELT_DOC_ENDPOINT = 'https://api.gdeltproject.org/api/v2/doc/doc'

/**
 * Articles to request from artlist mode, scaled to the active time range.
 * GDELT's documented max is 250 (default 75). Wider windows pull more articles
 * so the client-side country/language breakdowns stay representative.
 */
export function maxRecordsFor(timeRange: TimeRange): number {
  switch (timeRange) {
    case '24h': return 50
    case '7d':  return 100
    case '30d': return 150
  }
}

/**
 * Sort order for artlist mode.
 *
 * GDELT supports: hybridrel (default — relevance + outlet popularity),
 * datedesc, dateasc, tonedesc, toneasc.
 *
 * We choose `datedesc` because the dashboard is a "live news pulse" — users
 * want the freshest coverage, not the most editorially-prominent. Timeline
 * charts already show coverage volume across the full window, so relevance
 * weighting is not needed for the article list.
 */
export const ARTICLES_SORT: 'hybridrel' | 'datedesc' | 'dateasc' | 'tonedesc' | 'toneasc' = 'datedesc'

/**
 * In-memory cache of full dashboard payloads.
 * TTL pairs with the 60s manual-refresh throttle in useDashboardData so that
 * rapid topic/region/timeRange toggles within a minute don't re-hit GDELT.
 */
const CACHE_TTL_MS = 60_000
const dashboardCache = new Map<string, { data: NewsDashboardData; ts: number }>()

function cacheKey(topic: string, region: NewsRegion | null, timeRange: TimeRange): string {
  return `${timeRange}::${region?.id ?? 'world'}::${topic.trim().toLowerCase()}`
}

/** Exposed for tests / manual cache busting. */
export function clearDashboardCache(): void {
  dashboardCache.clear()
}

/**
 * Map TimeRange to GDELT timespan parameter.
 * Per docs, accepted units: 15min, 1h/1hours, 7d/7days, 2w/2weeks, 3m/3months.
 * We use the short forms which the live API accepts (verified via curl).
 */
function timespanParam(timeRange: TimeRange): string {
  switch (timeRange) {
    case '24h': return '24h'
    case '7d':  return '7d'
    case '30d': return '1m' // 1 month — the docs do not list "30d"; "1m" is the canonical 30-day equivalent
  }
}

/**
 * Catch-all query when the user has not entered a topic AND no region filter
 * applies. GDELT's DOC API requires SOME query expression, so we OR over the
 * eight largest source-language pools — together they cover ~95 % of GDELT's
 * monitored volume without biasing toward any single country or theme.
 */
const CATCH_ALL_QUERY =
  '(sourcelang:eng OR sourcelang:spa OR sourcelang:fra OR sourcelang:deu OR sourcelang:zho OR sourcelang:rus OR sourcelang:jpn OR sourcelang:ara)'

/**
 * Build a GDELT query string from a topic and optional region.
 *
 * Cases:
 *   - topic + region → `${topic} ${region}`
 *   - topic only     → topic
 *   - region only    → region (lets the user browse a country's coverage with no theme filter)
 *   - neither        → CATCH_ALL_QUERY (worldwide news across major languages)
 *
 * Operator notes (from official docs):
 *   - Multi-word topics with no quotes are AND'd as separate keywords.
 *   - To require an exact phrase, wrap it in double quotes: "open ai".
 *   - Boolean OR groups MUST be wrapped in parentheses: (a OR b).
 *     Parens are ONLY allowed around OR'd clauses — wrapping a single
 *     clause like `(sourcecountry:US)` is a syntax error and GDELT will
 *     return HTTP 200 with a plain-text error body (see top of file).
 *   - Single clauses (e.g. `sourcecountry:GM`) must stay bare.
 *   - URLSearchParams handles percent-encoding of spaces, quotes, parens,
 *     etc. correctly — no manual encoding needed beyond that.
 */
export function buildGdeltQuery(topic: string, region: NewsRegion | null): string {
  const t = (topic ?? '').trim()
  const r = region?.gdeltQuery?.trim() ?? ''
  if (t && r) return `${t} ${r}`
  if (t) return t
  if (r) return r
  return CATCH_ALL_QUERY
}

/**
 * Parse a GDELT date string ("YYYYMMDDTHHMMSSZ") to an ISO-8601 string.
 */
function parseGdeltDate(s: string): string {
  if (!s) return s
  const m = s.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/)
  if (!m) return s
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`
}

/**
 * Normalize a GDELT article record from the raw API shape.
 */
function normalizeArticle(raw: Record<string, unknown>): GdeltArticle {
  return {
    url: (raw['url'] as string) ?? '',
    url_mobile: (raw['url_mobile'] as string | undefined) ?? (raw['mobile_url'] as string | undefined),
    title: (raw['title'] as string) ?? '(untitled)',
    seendate: (raw['seendate'] as string) ?? '',
    socialimage: (raw['socialimage'] as string | undefined),
    domain: (raw['domain'] as string) ?? '',
    language: (raw['language'] as string | undefined),
    sourcecountry: (raw['sourcecountry'] as string | undefined),
    // tone is not returned by artlist mode — leave undefined unless present.
    tone: typeof raw['tone'] === 'number' ? (raw['tone'] as number) : undefined,
  }
}

/**
 * Read a fetch Response as JSON, but if the server returns a non-JSON body
 * (which GDELT does on query-syntax errors — HTTP 200 + text/html), throw a
 * descriptive Error containing the first 200 chars of the body.
 */
async function readJsonOrThrow(res: Response, label: string): Promise<unknown> {
  if (!res.ok) {
    let bodyPreview = ''
    try {
      bodyPreview = (await res.text()).trim().slice(0, 200)
    } catch {
      /* ignore */
    }
    const suffix = bodyPreview ? ` — ${bodyPreview}` : ''
    throw new Error(`GDELT ${label} request failed: HTTP ${res.status}${suffix}`)
  }

  // Sniff the body. GDELT advertises Content-Type but we read text first so
  // we can include the body in the error message if it isn't JSON.
  const text = await res.text()
  const trimmed = text.trim()
  if (!trimmed) return {}

  // Cheap heuristic: valid GDELT JSON always starts with `{` or `[`.
  if (trimmed[0] !== '{' && trimmed[0] !== '[') {
    throw new Error(`GDELT ${label} returned non-JSON body: ${trimmed.slice(0, 200)}`)
  }

  try {
    return JSON.parse(trimmed)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    throw new Error(`GDELT ${label} response was not valid JSON (${msg}): ${trimmed.slice(0, 200)}`)
  }
}

/**
 * Fetch with retry budget for transient failures.
 *
 * Retry policy (max 4 attempts total):
 *   - Network errors (TypeError "Failed to fetch", TimeoutError, /network|timeout|fetch/i):
 *       jittered backoff from RETRY_DELAYS_MS = [500ms, 1500ms, 4000ms].
 *       The first retry is fast on purpose: in dev, the first request can race
 *       with Vite's dependency optimizer and surface as a phantom CORS error
 *       even though the API itself is healthy (verified 2026-04-29). A 500ms
 *       retry recovers without the user noticing.
 *   - HTTP 500 / 502 / 503 / 504 (transient server): same backoff schedule.
 *   - HTTP 429 (rate-limited): honor Retry-After header (cap RATE_LIMIT_MAX_MS),
 *       fall back to RATE_LIMIT_DEFAULT_MS if absent. Then retry within the
 *       shared attempt budget.
 *   - Per-request hard timeout: REQUEST_TIMEOUT_MS via AbortSignal.timeout(),
 *       composed with the caller's signal via AbortSignal.any(). A timeout-
 *       induced abort is treated as transient (retried); a caller abort
 *       propagates immediately.
 *   - AbortError from the caller: propagate immediately, never retried.
 *   - Other 4xx and JSON-parse errors: no retry (deterministic).
 *
 * Jitter rationale: the three GDELT endpoints fire in parallel from
 * buildDashboardData, so without jitter their retries align and create
 * synchronized bursts that GDELT may rate-limit harder. ±25% jitter
 * desynchronizes them at zero cost.
 */
const RETRY_DELAYS_MS = [500, 1500, 4000]
const RATE_LIMIT_DEFAULT_MS = 5000
const RATE_LIMIT_MAX_MS = 5000
const REQUEST_TIMEOUT_MS = 20_000
const JITTER_RATIO = 0.25

function jitter(ms: number): number {
  const delta = ms * JITTER_RATIO
  return Math.round(ms - delta + Math.random() * (2 * delta))
}

/**
 * Sleep that rejects with AbortError if the caller's signal aborts mid-wait.
 * Without this, the retry loop would keep sleeping after the user toggled
 * topic/region/timeRange, then fire a stale request the hook has already
 * forgotten about.
 */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      const err = new Error('Aborted')
      err.name = 'AbortError'
      reject(err)
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      const err = new Error('Aborted')
      err.name = 'AbortError'
      reject(err)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Compose the caller's AbortSignal with a per-request timeout. Returns the
 * composite signal plus a `cleanup()` for the caller to clear the timeout
 * once fetch settles (so it does not keep firing after success).
 */
function withRequestTimeout(signal: AbortSignal | undefined): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  if (!signal) return timeoutSignal
  // AbortSignal.any: composes signals — aborts when any input aborts.
  // Available in all modern browsers (Chrome 116+, Safari 17.4+, Firefox 124+).
  return AbortSignal.any([signal, timeoutSignal])
}

/**
 * Parse a Retry-After header. Per RFC 7231 it is either:
 *   - delta-seconds (integer): "120"
 *   - HTTP-date: "Wed, 21 Oct 2025 07:28:00 GMT"
 * Returns milliseconds to wait, capped at RATE_LIMIT_MAX_MS so the user is not
 * left waiting indefinitely. Returns null when the header is absent or unparseable.
 */
function parseRetryAfter(header: string | null): number | null {
  if (!header) return null
  const seconds = Number(header)
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, RATE_LIMIT_MAX_MS)
  }
  const date = Date.parse(header)
  if (!Number.isNaN(date)) {
    return Math.min(Math.max(0, date - Date.now()), RATE_LIMIT_MAX_MS)
  }
  return null
}

/**
 * Status codes we treat as transient server-side glitches and retry. 5xx
 * other than these (e.g. 501 Not Implemented) are deterministic and bubble up.
 */
const TRANSIENT_STATUS = new Set([500, 502, 503, 504])

async function fetchJsonWithRetry(url: string, label: string, signal?: AbortSignal): Promise<unknown> {
  let attempt = 0

  while (true) {
    if (signal?.aborted) {
      const err = new Error('Aborted')
      err.name = 'AbortError'
      throw err
    }

    let res: Response
    try {
      res = await fetch(url, {
        signal: withRequestTimeout(signal),
        // Accept is in the CORS-safelisted-request-headers, so adding it
        // does not trigger a preflight. Helps any intermediate caches /
        // proxies pick the JSON response.
        headers: { Accept: 'application/json' },
      })
    } catch (err) {
      // Caller cancelled — never retry, propagate.
      if (signal?.aborted) throw err

      const isAbort = err instanceof Error && err.name === 'AbortError'
      // AbortSignal.timeout fires either AbortError (older runtimes) or
      // TimeoutError (newer). Both indicate a per-request timeout we own,
      // not a caller cancel — treat as transient.
      const isTimeout = err instanceof Error && err.name === 'TimeoutError'
      if (isAbort && !isTimeout) throw err

      const looksTransient =
        isTimeout ||
        err instanceof TypeError ||
        (err instanceof Error && /network|timeout|fetch/i.test(err.message))

      if (!looksTransient || attempt >= RETRY_DELAYS_MS.length) throw err

      await sleep(jitter(RETRY_DELAYS_MS[attempt]), signal)
      attempt++
      continue
    }

    if (res.status === 429) {
      const wait = parseRetryAfter(res.headers.get('Retry-After')) ?? RATE_LIMIT_DEFAULT_MS
      if (attempt >= RETRY_DELAYS_MS.length) {
        throw new Error(`GDELT ${label} rate-limited (HTTP 429); retries exhausted after ${wait}ms wait`)
      }
      await sleep(wait, signal)
      attempt++
      continue
    }

    if (TRANSIENT_STATUS.has(res.status)) {
      if (attempt >= RETRY_DELAYS_MS.length) {
        // Out of retries — let readJsonOrThrow surface a descriptive error.
        return readJsonOrThrow(res, label)
      }
      await sleep(jitter(RETRY_DELAYS_MS[attempt]), signal)
      attempt++
      continue
    }

    return readJsonOrThrow(res, label)
  }
}

interface FetchParams {
  topic: string
  region: NewsRegion | null
  timeRange: TimeRange
  signal?: AbortSignal
}

/**
 * Fetch up to maxRecordsFor(timeRange) articles from GDELT DOC 2.0 (mode=artlist).
 * Uses sort=datedesc so the freshest items lead the list.
 */
export async function fetchArticles({ topic, region, timeRange, signal }: FetchParams): Promise<GdeltArticle[]> {
  const params = new URLSearchParams({
    query: buildGdeltQuery(topic, region),
    mode: 'artlist',
    format: 'json',
    maxrecords: String(maxRecordsFor(timeRange)),
    timespan: timespanParam(timeRange),
    sort: ARTICLES_SORT,
  })
  const url = `${GDELT_DOC_ENDPOINT}?${params.toString()}`

  const data = await fetchJsonWithRetry(url, 'articles', signal)

  if (typeof data !== 'object' || data === null) {
    throw new Error('GDELT articles response has unexpected shape')
  }
  const obj = data as Record<string, unknown>
  if (!Array.isArray(obj['articles'])) return []

  return (obj['articles'] as Record<string, unknown>[]).map(normalizeArticle)
}

/**
 * Generic timeline parser shared by coverage and tone modes.
 * Both return: { timeline: [{ series, data: [{ date, value }] }] }
 */
function parseTimelinePoints(data: unknown): { date: string; value: number }[] {
  if (typeof data !== 'object' || data === null) return []
  const obj = data as Record<string, unknown>
  const timeline = obj['timeline']
  if (!Array.isArray(timeline) || timeline.length === 0) return []

  const firstSeries = timeline[0] as Record<string, unknown>
  const points = firstSeries['data']
  if (!Array.isArray(points)) return []

  return (points as Record<string, unknown>[]).map((p) => ({
    date: parseGdeltDate((p['date'] as string) ?? ''),
    value: typeof p['value'] === 'number' ? (p['value'] as number) : parseFloat(String(p['value'] ?? '0')),
  }))
}

/**
 * Fetch coverage timeline (mode=timelinevolraw).
 * Values are raw integer article counts per time bucket — matching the
 * "Article volume by date" chart label. (Use timelinevol if you want
 * GDELT's Volume-Intensity percentage instead.)
 */
export async function fetchCoverageTimeline({ topic, region, timeRange, signal }: FetchParams): Promise<TimelinePoint[]> {
  const params = new URLSearchParams({
    query: buildGdeltQuery(topic, region),
    mode: 'timelinevolraw',
    format: 'json',
    timespan: timespanParam(timeRange),
  })
  const url = `${GDELT_DOC_ENDPOINT}?${params.toString()}`

  const data = await fetchJsonWithRetry(url, 'coverage timeline', signal)
  return parseTimelinePoints(data).map(({ date, value }) => ({ date, value }))
}

/**
 * Fetch tone timeline (mode=timelinetone).
 * Values are "Average Tone" in GDELT's -10..+10 range.
 */
export async function fetchToneTimeline({ topic, region, timeRange, signal }: FetchParams): Promise<TonePoint[]> {
  const params = new URLSearchParams({
    query: buildGdeltQuery(topic, region),
    mode: 'timelinetone',
    format: 'json',
    timespan: timespanParam(timeRange),
  })
  const url = `${GDELT_DOC_ENDPOINT}?${params.toString()}`

  const data = await fetchJsonWithRetry(url, 'tone timeline', signal)
  return parseTimelinePoints(data).map(({ date, value }) => ({ date, tone: value }))
}

/**
 * Derive top-N breakdowns by field, sorted descending by count.
 *
 * NOTE on country/language breakdowns:
 *   GDELT exposes `mode=timelinesourcecountry` and `mode=timelinelang`, but
 *   live testing shows each call returns ONE pre-selected series only (e.g.
 *   "Sweden Volume Intensity") rather than a multi-country breakdown. They
 *   are therefore not a substitute for a top-N list. We compute breakdowns
 *   client-side from the article list — this is exact for the returned slice
 *   and avoids extra requests.
 */
export function deriveBreakdowns(articles: GdeltArticle[], field: 'sourcecountry' | 'language', topN = 8): BreakdownItem[] {
  const counts = new Map<string, number>()
  for (const a of articles) {
    const val = a[field]
    if (!val) continue
    counts.set(val, (counts.get(val) ?? 0) + 1)
  }

  const total = articles.length || 1

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([name, count]) => ({
      name,
      count,
      percentage: (count / total) * 100,
    }))
}

/**
 * Compute mean of tone values. Returns null if array is empty.
 */
function meanTone(points: TonePoint[]): number | null {
  if (points.length === 0) return null
  const sum = points.reduce((acc, p) => acc + p.tone, 0)
  return sum / points.length
}

function reasonMessage(reason: unknown): string {
  if (reason instanceof Error) return reason.message
  return String(reason)
}

/**
 * Orchestrates all GDELT fetches in parallel and assembles NewsDashboardData.
 *
 * Partial-failure resilience:
 *   - Each fetch is independent. If only the article fetch fails but the
 *     timelines succeed, we still return a usable payload (charts render)
 *     and surface the per-fetch error in `errors.articles`. The caller can
 *     show a targeted toast instead of blanking the whole dashboard.
 *   - We only THROW (full failure) if every fetch rejected, to keep the
 *     "global error" path meaningful for the existing App.tsx error toast.
 *
 * Caching:
 *   - Same (topic, region, timeRange) within CACHE_TTL_MS returns the cached
 *     payload. This pairs with the 60s manual-refresh throttle in the hook.
 */
export async function buildDashboardData({
  topic,
  region,
  timeRange,
  signal,
}: FetchParams): Promise<NewsDashboardData> {
  const key = cacheKey(topic, region, timeRange)
  const cached = dashboardCache.get(key)
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data
  }

  const [articlesResult, coverageResult, toneResult] = await Promise.allSettled([
    fetchArticles({ topic, region, timeRange, signal }),
    fetchCoverageTimeline({ topic, region, timeRange, signal }),
    fetchToneTimeline({ topic, region, timeRange, signal }),
  ])

  // If the user aborted, surface the AbortError so the hook can ignore it.
  if (signal?.aborted) {
    const abortErr = new Error('Aborted')
    abortErr.name = 'AbortError'
    throw abortErr
  }

  const articles: GdeltArticle[] = articlesResult.status === 'fulfilled' ? articlesResult.value : []
  const coverageTimeline: TimelinePoint[] = coverageResult.status === 'fulfilled' ? coverageResult.value : []
  const toneTimeline: TonePoint[] = toneResult.status === 'fulfilled' ? toneResult.value : []

  const errors = {
    articles: articlesResult.status === 'rejected' ? reasonMessage(articlesResult.reason) : null,
    coverage: coverageResult.status === 'rejected' ? reasonMessage(coverageResult.reason) : null,
    tone: toneResult.status === 'rejected' ? reasonMessage(toneResult.reason) : null,
  }

  // Total failure: nothing worked — escalate so the global error toast fires.
  if (
    articlesResult.status === 'rejected' &&
    coverageResult.status === 'rejected' &&
    toneResult.status === 'rejected'
  ) {
    throw articlesResult.reason
  }

  const sourceCountries = deriveBreakdowns(articles, 'sourcecountry')
  const languages = deriveBreakdowns(articles, 'language')
  const averageTone = meanTone(toneTimeline)

  const result: NewsDashboardData = {
    articles,
    coverageTimeline,
    toneTimeline,
    sourceCountries,
    languages,
    averageTone,
    topSourceCountry: sourceCountries[0]?.name ?? null,
    topLanguage: languages[0]?.name ?? null,
    errors,
  }

  dashboardCache.set(key, { data: result, ts: Date.now() })
  return result
}

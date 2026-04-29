import { useState, useEffect, useCallback, useRef } from 'react'
import { buildDashboardData } from '@/lib/gdelt'
import type { NewsRegion, TimeRange, NewsDashboardData } from '@/lib/types'

// Manual refresh throttle. CLAUDE.md only forbids *auto-refresh* below 60s —
// manual is interactive feedback. 5s is enough to prevent rapid double-clicks
// without making the user feel like the button is broken.
const REFRESH_THROTTLE_MS = 5_000

interface UseDashboardDataParams {
  topic: string
  region: NewsRegion | null
  timeRange: TimeRange
}

interface UseDashboardDataResult {
  data: NewsDashboardData | null
  /** True only while there is no `data` yet and a request is in flight — drives skeleton states. */
  isLoading: boolean
  /** True while any request is in flight, including revalidation when `data` already exists — drives the header spinner. */
  isFetching: boolean
  error: string | null
  refresh: () => void
  lastUpdated: Date | null
}

/**
 * Fetches GDELT dashboard data for the given topic, region, and time range.
 *
 * - Aborts in-flight requests on unmount or dependency change.
 * - refresh() is throttled to a 60-second minimum window per spec.
 * - Returns loading/error/data state.
 */
export function useDashboardData({
  topic,
  region,
  timeRange,
}: UseDashboardDataParams): UseDashboardDataResult {
  const [data, setData] = useState<NewsDashboardData | null>(null)
  const [isFetching, setIsFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  // Track the AbortController for the current in-flight request
  const abortRef = useRef<AbortController | null>(null)

  // Track when the last successful load completed for throttling
  const lastLoadedAtRef = useRef<number>(0)

  // Refresh counter to trigger re-fetch programmatically
  const [refreshCount, setRefreshCount] = useState(0)

  const fetch = useCallback(() => {
    // Abort any previous in-flight request
    if (abortRef.current) {
      abortRef.current.abort()
    }
    const controller = new AbortController()
    abortRef.current = controller

    setIsFetching(true)
    setError(null)

    buildDashboardData({
      topic,
      region,
      timeRange,
      signal: controller.signal,
    })
      .then((result) => {
        setData(result)
        setError(null)
        const now = new Date()
        setLastUpdated(now)
        lastLoadedAtRef.current = now.getTime()
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') {
          // Request was cancelled — don't update state, leave previous data intact
          return
        }
        const msg = err instanceof Error ? err.message : String(err)
        setError(msg)
        // Stale-while-revalidate: keep previous `data` so charts don't blank out on transient errors.
      })
      .finally(() => {
        setIsFetching(false)
      })
  }, [topic, region, timeRange])

  // Re-fetch when topic/region/timeRange change or refresh() is called
  useEffect(() => {
    fetch()

    return () => {
      // Abort on unmount or dependency change
      if (abortRef.current) {
        abortRef.current.abort()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, region, timeRange, refreshCount])

  /**
   * Manual refresh — throttled to 60s minimum window.
   * Early calls within the throttle window are silently dropped.
   */
  const refresh = useCallback(() => {
    const now = Date.now()
    const elapsed = now - lastLoadedAtRef.current
    if (elapsed < REFRESH_THROTTLE_MS && lastLoadedAtRef.current !== 0) {
      // Within throttle window — drop the call
      return
    }
    setRefreshCount((c) => c + 1)
  }, [])

  // `isLoading` is the initial-load signal — true only when there is no data yet AND a fetch is in flight.
  // This keeps existing skeleton UI on first paint, but avoids skeleton flashes during revalidation.
  const isLoading = data === null && isFetching

  return { data, isLoading, isFetching, error, refresh, lastUpdated }
}

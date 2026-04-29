import { useEffect, useState } from 'react'
import type { NewsRegion } from '@/lib/types'

// Natural Earth 1:110m countries — bundled by react-globe.gl as the canonical
// dataset for polygon overlays. ~488 kB raw, ~120 kB gzipped from GitHub raw.
// One-time fetch, aggressively cached by the browser & GitHub's CDN.
const GEOJSON_URL =
  'https://raw.githubusercontent.com/vasturiano/react-globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson'

// Map each ISO 3166-1 alpha-2 country code present in the Natural Earth
// dataset to one of our NewsRegion ids. Many ISO codes can map to the same
// region (Middle East spans IL/SA/AE/IR/JO).
// Natural Earth fallback: a handful of countries have ISO_A2 == ISO_A2_EH ==
// ISO_A3_EH == "-99" in this dataset (France, Norway, …). For those we match
// by the `ADMIN` property instead.
const ADMIN_TO_REGION_ID: Record<string, string> = {
  France: 'fr',
}

const ISO_TO_REGION_ID: Record<string, string> = {
  US: 'us',
  CA: 'ca',
  MX: 'mx',
  DE: 'de',
  GB: 'uk',
  FR: 'fr',
  ES: 'es',
  IT: 'it',
  PL: 'pl',
  UA: 'ua',
  RU: 'ru',
  TR: 'tr',
  CN: 'cn',
  IN: 'in',
  JP: 'jp',
  KR: 'kr',
  ID: 'id',
  BR: 'br',
  AR: 'ar',
  CL: 'cl',
  ZA: 'za',
  NG: 'ng',
  EG: 'eg',
  KE: 'ke',
  AU: 'au',
  // Middle East cluster — multiple sovereign polygons share one region.
  IL: 'me',
  SA: 'me',
  AE: 'me',
  IR: 'me',
  JO: 'me',
}

export interface CountryFeature {
  type: 'Feature'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry: any
  properties: {
    ADMIN: string
    ISO_A2: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [k: string]: any
  }
  /** Custom annotation: the NewsRegion id this polygon represents. */
  __regionId: string
}

interface RawFeature {
  type: 'Feature'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry: any
  properties: {
    ISO_A2: string
    /**
     * Natural Earth fallback code. For a handful of countries (notably
     * France and Norway) ISO_A2 is "-99" — the alpha-2 we want lives in
     * ISO_A2_EH instead. Always check both.
     */
    ISO_A2_EH?: string
    ADMIN: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [k: string]: any
  }
}

/**
 * useCountryFeatures — fetches the Natural Earth 1:110m GeoJSON once,
 * filters it down to the polygons that correspond to entries in
 * NEWS_REGIONS, and tags each one with its target region id so click /
 * hover handlers can resolve back to a NewsRegion in O(1).
 *
 * Fails silently (returns []) if the network request fails — the globe
 * remains fully functional via the pin layer.
 */
export function useCountryFeatures(regions: NewsRegion[]): CountryFeature[] {
  const [features, setFeatures] = useState<CountryFeature[]>([])

  useEffect(() => {
    let cancelled = false
    const knownIds = new Set(regions.map((r) => r.id))

    fetch(GEOJSON_URL, { cache: 'force-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`GeoJSON fetch failed: ${r.status}`)
        return r.json() as Promise<{ features: RawFeature[] }>
      })
      .then((data) => {
        if (cancelled) return
        const out: CountryFeature[] = []
        for (const f of data.features) {
          const rawIso = f.properties?.ISO_A2
          const ehIso = f.properties?.ISO_A2_EH
          const iso =
            rawIso && rawIso !== '-99'
              ? rawIso
              : ehIso && ehIso !== '-99'
                ? ehIso
                : null
          let regionId = iso ? ISO_TO_REGION_ID[iso] : undefined
          // Name-based fallback for countries with broken ISO codes in
          // Natural Earth (e.g. France: ISO_A2 == ISO_A2_EH == "-99").
          if (!regionId) {
            const admin = f.properties?.ADMIN
            if (typeof admin === 'string') regionId = ADMIN_TO_REGION_ID[admin]
          }
          if (!regionId || !knownIds.has(regionId)) continue
          out.push({
            type: 'Feature',
            geometry: f.geometry,
            properties: f.properties,
            __regionId: regionId,
          })
        }
        setFeatures(out)
      })
      .catch(() => {
        // Silent failure — pins still render and function normally.
      })

    return () => {
      cancelled = true
    }
  }, [regions])

  return features
}

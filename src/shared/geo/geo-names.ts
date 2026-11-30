import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Translated continent and zone names.
 *
 * The server sends geography as English strings — `region: 'Asia'`, `subregion:
 * 'South-Eastern Asia'` — because those labels are the join key between the country catalog
 * and the language catalog, and a stable wire value is worth more than a pre-translated one.
 * This is the single place that turns one into something a Lao or Thai admin can read.
 *
 * MISSES FALL BACK TO THE ENGLISH THE SERVER SENT, never to the dotted key. A subregion added
 * to the backend catalog before this bundle catches up should render as "Central Asia", not as
 * `geo.zones.centralAsia`.
 */

/** `'South-Eastern Asia'` → `'southEasternAsia'`; matches the key shape in `shared/i18n/geo`. */
export function geoKey(name: string): string {
  const words = name.match(/[A-Za-z0-9]+/g) ?? []
  return words
    .map((w, i) =>
      i === 0
        ? w.toLowerCase()
        : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    )
    .join('')
}

export function useGeoNames() {
  const { t } = useTranslation()
  // Memoised on `t`, which react-i18next swaps only when the language changes. Callers put
  // this object in `useMemo` deps, so a fresh identity on every render would quietly turn
  // their memoisation off.
  return useMemo(
    () => ({
      /** Continent. */
      region: (name: string) =>
        name ? t(`geo.regions.${geoKey(name)}`, name) : '',
      /** UN subregion — what the pickers call a zone. */
      zone: (name: string) =>
        name ? t(`geo.zones.${geoKey(name)}`, name) : '',
    }),
    [t]
  )
}

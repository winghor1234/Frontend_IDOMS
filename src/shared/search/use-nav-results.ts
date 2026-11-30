import * as React from 'react'
import { useTranslation } from 'react-i18next'
import {
  matchesQuery,
  useNavSections,
} from '@/shared/components/layout/sidebar-sections'
import type { PaletteItem } from './types'

/**
 * "Go to" results — every page the user can actually reach.
 *
 * Sourced from `useNavSections()`, the SAME already permission- and entitlement-filtered
 * list the sidebar renders from. Re-deriving from `sidebar-config.ts` here would let the
 * palette drift from the sidebar and offer a page the sidebar hides; reusing the hook makes
 * that impossible by construction.
 */
export function useNavResults(query: string, idleLimit = 6): PaletteItem[] {
  const { t } = useTranslation()
  const sections = useNavSections()

  return React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const out: PaletteItem[] = []
    for (const section of sections) {
      const groupLabel = t(section.label, { defaultValue: section.label })
      for (const item of section.items) {
        const label = t(item.label, { defaultValue: item.label })
        // Same matcher as the sidebar filter — deliberately no NFD normalisation, since Lao
        // writes vowels and tone marks as combining characters (see `matchesQuery`'s own doc).
        if (q && !matchesQuery(label, q)) continue
        out.push({
          kind: 'nav',
          value: `nav:${item.path}`,
          label,
          sublabel: groupLabel,
          icon: item.icon,
          route: item.path,
        })
      }
    }
    return q ? out : out.slice(0, idleLimit)
  }, [sections, query, t, idleLimit])
}

import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { PERMISSIONS } from '@/core/constants/permissions'
import { ROUTES } from '@/core/constants/routes'
import { useCanCheck } from '@/core/permissions/permission-hooks'
import { useNavSections } from '@/shared/components/layout/sidebar-sections'

import {
  clearRecents as clearRecentsStore,
  pushRecent,
  readRecents,
  recentToPaletteItem,
} from './recents-store'
import type { PaletteItem } from './types'
import { useNavResults } from './use-nav-results'

export interface UsePaletteItemsResult {
  recentItems: PaletteItem[]
  navResults: PaletteItem[]
  /** The one suggestion on the no-results state ("Look in Trash") — empty otherwise. */
  suggestionItems: PaletteItem[]
  /** Every selectable row across every visible section, in render order — what the selection
   *  hook needs, without re-deriving it itself. */
  allItems: PaletteItem[]
  trimmed: string
  showRecents: boolean
  /** A non-empty query matched no page. `SearchResults` shows `NoResults` instead of an empty
   *  list; `suggestionItems` carries its one interactive row so it stays part of the same
   *  keyboard-navigable list. */
  showNoResults: boolean
  clearRecentItems: () => void
}

/**
 * Everything the palette can show: recents (empty query only), the pages that match the query,
 * and — when nothing matches — the "Look in Trash" suggestion.
 */
export function usePaletteItems(query: string): UsePaletteItemsResult {
  const { t } = useTranslation()
  const canCheck = useCanCheck()
  const sections = useNavSections()
  const navResults = useNavResults(query)

  const trimmed = query.trim()
  const showRecents = trimmed === ''
  const showNoResults = trimmed !== '' && navResults.length === 0

  // Bumped by `clearRecentItems` — `readRecents()` reads localStorage directly, so nothing
  // else here would otherwise notice a clear and re-derive an empty list.
  const [recentsTick, setRecentsTick] = React.useState(0)
  const clearRecentItems = React.useCallback(() => {
    clearRecentsStore()
    setRecentsTick((n) => n + 1)
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: recentsTick isn't read in the body — it's a pure trigger bumped by clearRecentItems to force a recompute, same pattern as date-time-picker.tsx's dayStart.
  const recentItems = React.useMemo(() => {
    if (!showRecents) return []
    // Re-gate on every render against the sidebar's own permission-filtered list: a page hidden
    // by a permission change — or one an older build stored that no longer exists — must not
    // survive as a clickable "recent".
    const reachable = new Set(
      sections.flatMap((section) => section.items.map((item) => item.path))
    )
    return readRecents()
      .filter((r) => reachable.has(r.route))
      .map(recentToPaletteItem)
  }, [showRecents, sections, recentsTick])

  const suggestionItems = React.useMemo<PaletteItem[]>(() => {
    if (!showNoResults || !canCheck(PERMISSIONS.RESTORE)) return []
    return [
      {
        kind: 'command',
        value: 'command:trash',
        label: t('search.suggestions.trash'),
        sublabel: null,
        icon: 'Trash2',
        // The Trash Center — the suggestion is gated like the page itself.
        route: ROUTES.TRASH,
      },
    ]
  }, [showNoResults, canCheck, t])

  const allItems = React.useMemo(
    () => [...recentItems, ...navResults, ...suggestionItems],
    [recentItems, navResults, suggestionItems]
  )

  return {
    recentItems,
    navResults,
    suggestionItems,
    allItems,
    trimmed,
    showRecents,
    showNoResults,
    clearRecentItems,
  }
}

/** One place decides what a recent remembers, so every way of opening a result records the
 *  same entry. */
export function rememberRecent(item: PaletteItem): void {
  pushRecent({
    value: item.value.replace(/^recent:/, ''),
    label: item.label,
    sublabel: item.sublabel,
    route: item.route,
    icon: item.icon,
  })
}

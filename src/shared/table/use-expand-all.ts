import type { ExpandedState } from '@tanstack/react-table'
import * as React from 'react'

/**
 * An explicit `{ [rowId]: true }` record for every row that HAS sub-rows — the seed for
 * `defaultExpandedAll`. TanStack's `ExpandedState` also accepts the literal `true` for
 * "every row expanded," which reads simpler, but collapsing a single row from that state
 * does not reliably re-derive back to a per-row record (confirmed empirically: the
 * disclosure chevron stopped collapsing its row), and even where it does, `true` never
 * resets on its own when `data` changes — a page navigated to AFTER a manual collapse
 * would inherit that stale record instead of starting fresh. An explicit record avoids
 * both: it is rebuilt from `data` below whenever the page/filter changes.
 */
export function computeExpandedAll<TData>(
  data: TData[],
  getSubRows?: (row: TData) => TData[] | undefined,
  keyExtractor?: (row: TData) => string
): Record<string, boolean> {
  if (!getSubRows || !keyExtractor) return {}
  const next: Record<string, boolean> = {}
  for (const row of data) {
    const subRows = getSubRows(row)
    if (subRows && subRows.length > 0) next[keyExtractor(row)] = true
  }
  return next
}

export type ExpandAllApi = {
  /** Row ids on the CURRENT page that have sub-rows. */
  groupKeys: string[]
  groupCount: number
  expandedCount: number
  isAllExpanded: boolean
  toggleExpandAll: () => void
}

/** Merge `keys` into an existing record without dropping another page's entries. */
function withKeysExpanded(
  prev: ExpandedState,
  keys: string[]
): Record<string, boolean> {
  const base = prev === true ? {} : { ...prev }
  for (const key of keys) base[key] = true
  return base
}

type UseExpandAllArgs<TData> = {
  data: TData[]
  getSubRows?: (row: TData) => TData[] | undefined
  keyExtractor?: (row: TData) => string
  /** Start every expandable row open, and keep later pages open too. */
  defaultExpandedAll?: boolean
}

/**
 * Owns `ExpandedState` for `DataTable` and derives the bulk expand/collapse control from it.
 *
 * The record is deliberately never cleared when `data` changes: row ids are content-derived
 * (e.g. `g:<group_key>`, or `g:<first row id>` where the group's own key is not stable), so
 * expansion survives paging and filtering for free. What does NOT come
 * for free is intent — "Expand all" only ever wrote the keys it could see, so paging forward
 * landed on a collapsed page. `expandAllIntent` carries that decision to later pages until
 * the user collapses again.
 */
export function useExpandAll<TData>({
  data,
  getSubRows,
  keyExtractor,
  defaultExpandedAll = false,
}: UseExpandAllArgs<TData>): ExpandAllApi & {
  expanded: ExpandedState
  setExpanded: React.Dispatch<React.SetStateAction<ExpandedState>>
} {
  const groupKeys = React.useMemo(
    () => Object.keys(computeExpandedAll(data, getSubRows, keyExtractor)),
    [data, getSubRows, keyExtractor]
  )
  const [expanded, setExpanded] = React.useState<ExpandedState>(() =>
    defaultExpandedAll ? withKeysExpanded({}, groupKeys) : {}
  )
  const expandAllIntent = React.useRef(defaultExpandedAll)

  // Callers pass `keyExtractor` as an inline arrow, so `groupKeys` is a fresh array on every
  // render and cannot itself be an effect dependency. Key the effect on the CONTENT instead,
  // so it fires once per genuinely new page/filter rather than on every render — otherwise it
  // would re-expand a group the instant the user collapsed it.
  const groupKeysSignature = groupKeys.join(' ')
  React.useEffect(() => {
    if (!expandAllIntent.current) return
    const keys = groupKeysSignature ? groupKeysSignature.split(' ') : []
    if (keys.length === 0) return
    setExpanded((prev) => withKeysExpanded(prev, keys))
  }, [groupKeysSignature])

  const expandedCount = groupKeys.filter(
    (key) => expanded === true || (expanded as Record<string, boolean>)[key]
  ).length
  const groupCount = groupKeys.length
  const isAllExpanded = groupCount > 0 && expandedCount === groupCount

  const toggleExpandAll = () => {
    if (isAllExpanded) {
      expandAllIntent.current = false
      setExpanded({})
      return
    }
    expandAllIntent.current = true
    setExpanded((prev) => withKeysExpanded(prev, groupKeys))
  }

  return {
    expanded,
    setExpanded,
    groupKeys,
    groupCount,
    expandedCount,
    isAllExpanded,
    toggleExpandAll,
  }
}

import { useNavigate, useSearch } from '@tanstack/react-router'
import { useCallback, useMemo, useState } from 'react'

import { useMe } from '@/core/auth/auth-hooks'

import {
  useActivityFacets,
  useActivityList,
  useActivityStats,
} from '../api/queries'
import type { ActivitySearchParams } from '../model/types'

/** `?action=CREATE,UPDATE` ⇄ `['CREATE','UPDATE']`. */
function toList(value: string | undefined): string[] {
  return value ? value.split(',').filter(Boolean) : []
}
function toParam(list: string[]): string | undefined {
  return list.length > 0 ? list.join(',') : undefined
}

/** Range key → the `date_from` the API wants. `all` means no lower bound. */
function rangeToDateFrom(range: string): string | undefined {
  if (range === 'all') return undefined
  const days = Number(range)
  if (!Number.isFinite(days)) return undefined
  const from = new Date()
  from.setDate(from.getDate() - days)
  from.setHours(0, 0, 0, 0)
  return from.toISOString()
}

/**
 * All Activity page state.
 *
 * Filters live in the URL, not component state, so a filtered view is a link someone
 * can paste to a colleague — which is most of the value of having a change history in
 * the first place.
 */
export function useActivity() {
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as ActivitySearchParams
  const me = useMe()

  const [range, setRange] = useState('7')
  const [searchDraft, setSearchDraft] = useState(search.q ?? '')

  const actions = useMemo(() => toList(search.action), [search.action])
  const entityTypes = useMemo(
    () => toList(search.entity_type),
    [search.entity_type]
  )
  const severities = useMemo(() => toList(search.severity), [search.severity])
  const actorIds = useMemo(() => toList(search.actor_id), [search.actor_id])

  const patch = useCallback(
    (next: Partial<ActivitySearchParams>) => {
      void navigate({
        to: '.',
        search: (prev: ActivitySearchParams) => {
          const merged = { ...prev, ...next }
          // Strip empties so the URL stays readable and two identical views share a key.
          for (const key of Object.keys(
            merged
          ) as (keyof ActivitySearchParams)[]) {
            const value = merged[key]
            if (value === undefined || value === '' || value === false) {
              delete merged[key]
            }
          }
          return merged
        },
        replace: true,
      })
    },
    [navigate]
  )

  /** What both the list and the tiles filter on — one object, so they cannot disagree. */
  const filters = useMemo(
    () => ({
      q: search.q,
      action: toParam(actions),
      severity: toParam(severities),
      entity_type: toParam(entityTypes),
      entity_id: search.entity_id,
      actor_id: toParam(actorIds),
      session_id: search.session_id,
      staff_only: search.staff_only,
      branch_id: search.branch_id,
      mine: search.mine,
      date_from: rangeToDateFrom(range),
      date_to: search.date_to,
    }),
    [
      search.q,
      search.entity_id,
      search.session_id,
      search.staff_only,
      search.branch_id,
      search.mine,
      search.date_to,
      actions,
      severities,
      entityTypes,
      actorIds,
      range,
    ]
  )

  /**
   * What the facet COUNTS are computed over.
   *
   * The context dimensions (search, date range, branch, the record or session being
   * inspected) are kept, so "CREATE 12" means twelve in the view you are actually looking
   * at. Previously this passed `{}` — all-time org totals sitting next to a seven-day list,
   * which made every number wrong and the tiles unusable for judging whether a filter is
   * worth clicking.
   *
   * The four FACETED dimensions are deliberately omitted. Filtering the facets by the
   * action you already picked would leave `facets.actions` holding exactly that one action,
   * and `ActivityFilterSentence` builds its MultiSlot choices from that list — so a second
   * action would become unselectable. A facet must not narrow itself.
   */
  const facetFilters = useMemo(
    () => ({
      q: filters.q,
      entity_id: filters.entity_id,
      session_id: filters.session_id,
      staff_only: filters.staff_only,
      branch_id: filters.branch_id,
      mine: filters.mine,
      date_from: filters.date_from,
      date_to: filters.date_to,
    }),
    [filters]
  )

  const list = useActivityList(filters)
  const stats = useActivityStats(filters)
  const facets = useActivityFacets(facetFilters)

  const items = useMemo(
    () => list.data?.pages.flatMap((p) => p.items) ?? [],
    [list.data]
  )
  const total = list.data?.pages[0]?.total ?? 0

  const hasActiveFilters = Boolean(
    search.q ||
      actions.length > 0 ||
      severities.length > 0 ||
      entityTypes.length > 0 ||
      actorIds.length > 0 ||
      search.entity_id ||
      search.session_id ||
      search.staff_only ||
      search.branch_id ||
      search.mine
  )

  const clearFilters = useCallback(() => {
    setSearchDraft('')
    setRange('7')
    void navigate({ to: '.', search: {}, replace: true })
  }, [navigate])

  /**
   * "Widen the search" from the no-results state. Dropping to 90 days across all
   * branches is the answer to the most common dead end — a filter that is right in kind
   * but too narrow in range.
   */
  const widenSearch = useCallback(() => {
    setRange('90')
    patch({ branch_id: undefined, mine: undefined })
  }, [patch])

  return {
    // state
    filters,
    range,
    actions,
    severities,
    entityTypes,
    actorIds,
    entityId: search.entity_id,
    sessionId: search.session_id,
    staffOnly: Boolean(search.staff_only),
    branchId: search.branch_id,
    selectedId: search.selected,
    searchDraft,
    mine: Boolean(search.mine),
    hasActiveFilters,
    currentUserId: me.data?.user?.id ? String(me.data.user.id) : undefined,

    // data
    items,
    total,
    stats: stats.data,
    statsLoading: stats.isLoading,
    facets: facets.data,
    isLoading: list.isLoading,
    isError: list.isError,
    isFetchingMore: list.isFetchingNextPage,
    hasMore: list.hasNextPage,
    fetchMore: list.fetchNextPage,
    refetch: list.refetch,

    // actions
    setSearchDraft,
    submitSearch: (value: string) => patch({ q: value || undefined }),
    setActions: (next: string[]) => patch({ action: toParam(next) }),
    setSeverities: (next: string[]) => patch({ severity: toParam(next) }),
    setStaffOnly: (next: boolean) => patch({ staff_only: next || undefined }),
    clearSession: () => patch({ session_id: undefined }),
    setEntityTypes: (next: string[]) => patch({ entity_type: toParam(next) }),
    setActors: (next: string[]) => patch({ actor_id: toParam(next) }),
    setBranch: (next: string | undefined) => patch({ branch_id: next }),
    setRange,
    setMine: (next: boolean) => patch({ mine: next || undefined }),
    select: (id: string) => patch({ selected: id }),
    clearSelection: () => patch({ selected: undefined }),
    clearFilters,
    widenSearch,
  }
}

import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query'

import type {
  ActivityDetail,
  ActivityFacets,
  ActivityItem,
  ActivityStats,
} from '../model/types'
import {
  type ActivityFilterParams,
  type ActivityListParams,
  activityApi,
} from './client'

export const activityKeys = {
  all: ['system', 'activity'] as const,
  list: (params: ActivityFilterParams) =>
    [...activityKeys.all, 'list', params] as const,
  stats: (params: ActivityFilterParams) =>
    [...activityKeys.all, 'stats', params] as const,
  facets: (params: ActivityFilterParams) =>
    [...activityKeys.all, 'facets', params] as const,
  detail: (id: string) => [...activityKeys.all, 'detail', id] as const,
  history: (type: string, id: string) =>
    [...activityKeys.all, 'history', type, id] as const,
}

const EMPTY_STATS: ActivityStats = {
  total: 0,
  today: 0,
  actors: 0,
  deletions: 0,
  needs_attention: 0,
}

const EMPTY_FACETS: ActivityFacets = {
  actions: [],
  severities: [],
  entity_types: [],
  actors: [],
  branches: [],
}

/**
 * The list pages by CURSOR, not page number.
 *
 * `audit_log` is the fastest-growing table in the product, and `OFFSET 50000` on it
 * degrades badly. Keyset paging stays flat — and it also can't skip or repeat a row
 * when new changes land while someone is reading, which a page-number pager would.
 */
export function useActivityList(params: ActivityListParams) {
  return useInfiniteQuery({
    queryKey: activityKeys.list(params),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const res = await activityApi.list({ ...params, cursor: pageParam })
      return res.data
    },
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    placeholderData: keepPreviousData,
  })
}

export function useActivityStats(params: ActivityFilterParams) {
  return useQuery({
    queryKey: activityKeys.stats(params),
    queryFn: async () => (await activityApi.stats(params)).data ?? EMPTY_STATS,
    placeholderData: keepPreviousData,
  })
}

export function useActivityFacets(params: ActivityFilterParams) {
  return useQuery({
    queryKey: activityKeys.facets(params),
    queryFn: async () =>
      (await activityApi.facets(params)).data ?? EMPTY_FACETS,
    placeholderData: keepPreviousData,
  })
}

export function useActivityDetail(id: string | undefined) {
  return useQuery<ActivityDetail>({
    queryKey: activityKeys.detail(id ?? ''),
    queryFn: async () => (await activityApi.detail(id as string)).data,
    enabled: Boolean(id),
  })
}

/** The per-record History drawer. `enabled` so a closed drawer costs nothing. */
export function useRecordHistory(
  entityType: string | undefined,
  entityId: string | undefined,
  enabled = true
) {
  return useQuery<{ items: ActivityItem[]; total: number }>({
    queryKey: activityKeys.history(entityType ?? '', entityId ?? ''),
    queryFn: async () =>
      (await activityApi.history(entityType as string, entityId as string))
        .data,
    enabled: Boolean(entityType && entityId && enabled),
  })
}

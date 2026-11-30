import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'

/**
 * The Activity endpoints all return `{ success, message, data }` with the payload
 * directly under `data` — never the `{ data: { item } }` variant some older routes use.
 * Typed precisely here so callers don't have to narrow a union that can't occur.
 */
type Envelope<T> = { success: boolean; message: string; data: T }

import type {
  ActivityDetail,
  ActivityFacets,
  ActivityPage,
  ActivityStats,
} from '../model/types'

/** Every filter the list, the tiles and the facet counts share. */
export type ActivityFilterParams = {
  q?: string
  action?: string
  severity?: string
  entity_type?: string
  entity_id?: string
  actor_id?: string
  session_id?: string
  staff_only?: boolean
  branch_id?: string
  date_from?: string
  date_to?: string
  mine?: boolean
}

/**
 * `mine` and `staff_only` are FLAGS: the backend reads them as `z.enum(['true','false'])`
 * and both only ever narrow, so sending `false` would be a filter that hides nothing while
 * still changing the query key. Absent ≠ false here.
 */
const FILTER_FLAGS = ['mine', 'staff_only'] as const

export type ActivityListParams = ActivityFilterParams & {
  cursor?: string
  limit?: number
}

export const activityApi = {
  list(params: ActivityListParams = {}): Promise<Envelope<ActivityPage>> {
    return apiClient.get(
      `${endpoints.system.activity}${toQuery({ limit: 50, ...params }, { flags: FILTER_FLAGS })}`
    )
  },
  detail(id: string): Promise<Envelope<ActivityDetail>> {
    return apiClient.get(endpoints.system.activityDetail(id))
  },
  stats(params: ActivityFilterParams = {}): Promise<Envelope<ActivityStats>> {
    return apiClient.get(
      `${endpoints.system.activityStats}${toQuery(params, { flags: FILTER_FLAGS })}`
    )
  },
  facets(params: ActivityFilterParams = {}): Promise<Envelope<ActivityFacets>> {
    return apiClient.get(
      `${endpoints.system.activityFacets}${toQuery(params, { flags: FILTER_FLAGS })}`
    )
  },
  /**
   * Every change to one record — powers the History drawer opened from a module table.
   * Separate endpoint because it is addressed by (type, id) and carries none of the
   * list's filter state.
   */
  history(
    entityType: string,
    entityId: string,
    limit = 20
  ): Promise<Envelope<{ items: ActivityPage['items']; total: number }>> {
    return apiClient.get(
      `${endpoints.system.history(encodeURIComponent(entityType), encodeURIComponent(entityId))}${toQuery({ limit })}`
    )
  },
}

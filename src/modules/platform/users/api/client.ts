import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { RequestOptions } from '@/core/utils/fetcher'

import type { ListMembersParams, PlatformMembersPage } from './types'

/**
 * The members list, as a plain client function.
 *
 * Split out of `queries.ts` — which built this URL by hand with `URLSearchParams` — because Export
 * Data reads the same list outside React and a second hand-rolled builder is exactly the drift
 * `toQuery` exists to prevent. `options` carries the export page loop's abort signal.
 *
 * ⚠ This is a PLATFORM route, so the response is the bare `{ items, total, limit, offset }`
 * envelope, not the `/modules/*` `{ success, data: { items, pagination } }` one.
 */
export const usersApi = {
  async list(
    params: ListMembersParams = {},
    options?: RequestOptions
  ): Promise<PlatformMembersPage> {
    return apiClient.get<PlatformMembersPage>(
      `${endpoints.users.list}${toQuery(params)}`,
      options
    )
  },
}

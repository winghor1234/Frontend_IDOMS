import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { ApiResponse, PaginatedApiResponse } from '@/core/types/api'
import type {
  TrashListParams,
  TrashPurgeResult,
  TrashResource,
  TrashRestoreResult,
  TrashRow,
  TrashSummary,
} from './types'

/**
 * The four calls behind every Trash surface. `resource` rides as a query param / body field
 * rather than a path segment, so `endpoints.trash` stays four bare paths no matter how
 * many resources the registry grows.
 */
export const trashApi = {
  summary(): Promise<ApiResponse<TrashSummary>> {
    return apiClient.get<ApiResponse<TrashSummary>>(endpoints.trash.summary)
  },

  list(params: TrashListParams): Promise<PaginatedApiResponse<TrashRow>> {
    return apiClient.get<PaginatedApiResponse<TrashRow>>(
      `${endpoints.trash.root}${toQuery(params)}`
    )
  },

  restore(
    resource: TrashResource,
    ids: string[]
  ): Promise<ApiResponse<TrashRestoreResult>> {
    return apiClient.post<ApiResponse<TrashRestoreResult>>(
      endpoints.trash.restore,
      { resource, ids }
    )
  },

  /** Permanent delete — the only irreversible operation in the feature. */
  purge(
    resource: TrashResource,
    ids: string[]
  ): Promise<ApiResponse<TrashPurgeResult>> {
    return apiClient.post<ApiResponse<TrashPurgeResult>>(
      endpoints.trash.purge,
      { resource, ids }
    )
  },
}

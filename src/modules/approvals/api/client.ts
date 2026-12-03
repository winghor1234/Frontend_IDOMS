import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { Paginated } from '@/modules/common/model/types'
import type { ApprovalListParams, ApprovalRequest } from '../model/types'

export const approvalsApi = {
  list: (params: ApprovalListParams = {}) =>
    apiClient.get<Paginated<ApprovalRequest>>(
      `${endpoints.approvals.list}${toQuery(params)}`
    ),
}

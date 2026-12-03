import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type { ApprovalListParams } from '../model/types'
import { approvalsApi } from './client'

export const approvalsKeys = {
  all: moduleKey('approvals'),
  list: (params: ApprovalListParams) =>
    [...approvalsKeys.all, 'list', params] as const,
}

export function useApprovalsQuery(params: ApprovalListParams, enabled = true) {
  return useQuery({
    queryKey: approvalsKeys.list(params),
    queryFn: () => approvalsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

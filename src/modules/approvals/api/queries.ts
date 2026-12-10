import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type {
  ApprovalDetail,
  ApprovalListParams,
  HistorySearch,
} from '../model/types'
import { approvalsApi } from './client'

export const approvalsKeys = {
  all: moduleKey('approvals'),
  list: (params: ApprovalListParams) =>
    [...approvalsKeys.all, 'list', params] as const,
  queue: () => [...approvalsKeys.all, 'queue'] as const,
  detail: (id: string) => [...approvalsKeys.all, 'detail', id] as const,
  history: (s: HistorySearch) => [...approvalsKeys.all, 'history', s] as const,
  preview: (type: string) => [...approvalsKeys.all, 'preview', type] as const,
}

export function useApprovalsQuery(params: ApprovalListParams, enabled = true) {
  return useQuery({
    queryKey: approvalsKeys.list(params),
    queryFn: () => approvalsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useApprovalQueue() {
  return useQuery({
    queryKey: approvalsKeys.queue(),
    queryFn: approvalsApi.queue,
    select: (d) => d.items,
  })
}

export function useApprovalDetail(id: string) {
  return useQuery({
    queryKey: approvalsKeys.detail(id),
    queryFn: () => approvalsApi.detail(id),
  })
}

/** Who a new request of `type` goes to first (the “send” confirmation). */
export function useApprovalPreview(type: string, enabled = true) {
  return useQuery({
    queryKey: approvalsKeys.preview(type),
    queryFn: () => approvalsApi.preview(type),
    enabled,
  })
}

export function useDecisionHistory(s: HistorySearch) {
  return useQuery({
    queryKey: approvalsKeys.history(s),
    queryFn: () => approvalsApi.history(s),
    placeholderData: keepPreviousData,
  })
}

/** New comment → the fresh list replaces the detail's comments. */
export function useAddApprovalComment(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: string) => approvalsApi.addComment(id, body),
    onSuccess: ({ items }) =>
      qc.setQueryData<ApprovalDetail>(
        approvalsKeys.detail(id),
        (d) => d && { ...d, comments: items }
      ),
  })
}

export function useRemindApprovers() {
  return useMutation({ mutationFn: approvalsApi.remind })
}

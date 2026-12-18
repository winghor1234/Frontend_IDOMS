import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type {
  ComplaintDetail,
  ComplaintListParams,
  ComplaintReportSearch,
} from '../model/types'
import { complaintsApi } from './client'

export const complaintsKeys = {
  all: moduleKey('complaints'),
  list: (p: ComplaintListParams) => [...complaintsKeys.all, 'list', p] as const,
  summary: () => [...complaintsKeys.all, 'summary'] as const,
  report: (p: ComplaintReportSearch) =>
    [...complaintsKeys.all, 'report', p] as const,
  detail: (id: string) => [...complaintsKeys.all, 'detail', id] as const,
  options: (q: string) => [...complaintsKeys.all, 'options', q] as const,
}

export function useComplaints(p: ComplaintListParams) {
  return useQuery({
    queryKey: complaintsKeys.list(p),
    queryFn: () => complaintsApi.list(p),
    placeholderData: keepPreviousData,
  })
}

export function useComplaintSummary() {
  return useQuery({
    queryKey: complaintsKeys.summary(),
    queryFn: complaintsApi.summary,
  })
}

export function useComplaintReport(p: ComplaintReportSearch) {
  return useQuery({
    queryKey: complaintsKeys.report(p),
    queryFn: () => complaintsApi.report(p),
    placeholderData: keepPreviousData,
  })
}

export function useComplaint(id: string) {
  return useQuery({
    queryKey: complaintsKeys.detail(id),
    queryFn: () => complaintsApi.get(id),
    enabled: Boolean(id),
  })
}

/** Officers (with their open load) and businesses (searched). */
export function useComplaintOptions(q: string, enabled = true) {
  return useQuery({
    queryKey: complaintsKeys.options(q),
    queryFn: () => complaintsApi.options(q || undefined),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Any write that answers with the complaint: keep it in the cache, refresh the lists. */
export function useComplaintWrite<V>(fn: (v: V) => Promise<ComplaintDetail>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (detail) => {
      qc.setQueryData(complaintsKeys.detail(detail.id), detail)
      qc.invalidateQueries({ queryKey: complaintsKeys.all })
    },
  })
}

/** "ມອບໝາຍ" one or many. */
export function useAssign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: {
      ids: string[]
      officer_id: string
      note: string | null
    }) => complaintsApi.assign(v.ids, v.officer_id, v.note),
    onSuccess: () => qc.invalidateQueries({ queryKey: complaintsKeys.all }),
  })
}

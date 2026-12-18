import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type {
  AuditDetail,
  AuditListParams,
  CriteriaLibrary,
} from '../model/types'
import { auditsApi } from './client'

export const auditsKeys = {
  all: moduleKey('audits'),
  list: (p: AuditListParams) => [...auditsKeys.all, 'list', p] as const,
  summary: (year: number) => [...auditsKeys.all, 'summary', year] as const,
  history: (year: number, q: string) =>
    [...auditsKeys.all, 'history', year, q] as const,
  detail: (id: string) => [...auditsKeys.all, 'detail', id] as const,
  options: (q: string) => [...auditsKeys.all, 'options', q] as const,
  criteria: () => [...auditsKeys.all, 'criteria'] as const,
}

export function useAudits(p: AuditListParams) {
  return useQuery({
    queryKey: auditsKeys.list(p),
    queryFn: () => auditsApi.list(p),
    placeholderData: keepPreviousData,
  })
}

export function useAuditSummary(year: number) {
  return useQuery({
    queryKey: auditsKeys.summary(year),
    queryFn: () => auditsApi.summary(year),
    placeholderData: keepPreviousData,
  })
}

export function useAuditHistory(year: number, q: string) {
  return useQuery({
    queryKey: auditsKeys.history(year, q),
    queryFn: () => auditsApi.history(year, q || undefined),
    placeholderData: keepPreviousData,
  })
}

export function useAudit(id: string) {
  return useQuery({
    queryKey: auditsKeys.detail(id),
    queryFn: () => auditsApi.get(id),
    enabled: Boolean(id),
  })
}

/** The form's pickers: auditors and registered businesses (searched). */
export function useAuditOptions(q: string, enabled = true) {
  return useQuery({
    queryKey: auditsKeys.options(q),
    queryFn: () => auditsApi.options(q || undefined),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useCriteria() {
  return useQuery({
    queryKey: auditsKeys.criteria(),
    queryFn: auditsApi.criteria,
  })
}

/** Any write that answers with the audit: keep it in the cache, refresh the lists. */
export function useAuditWrite<V>(fn: (v: V) => Promise<AuditDetail>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (detail) => {
      qc.setQueryData(auditsKeys.detail(detail.id), detail)
      qc.invalidateQueries({ queryKey: auditsKeys.all })
    },
  })
}

/** Any write to the criteria library / thresholds: answers with the whole library. */
export function useCriteriaWrite<V>(fn: (v: V) => Promise<CriteriaLibrary>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (lib) => {
      qc.setQueryData(auditsKeys.criteria(), lib)
      qc.invalidateQueries({ queryKey: auditsKeys.all })
    },
  })
}

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { obligationsKeys } from '@/modules/obligations/api/queries'
import type { PeriodListParams, PlanPayload } from '../model/types'
import { periodsApi } from './client'

export const periodsKeys = {
  all: moduleKey('periods'),
  list: (params: PeriodListParams) =>
    [...periodsKeys.all, 'list', params] as const,
  calendar: (from: string, to: string) =>
    [...periodsKeys.all, 'calendar', from, to] as const,
  detail: (id: string) => [...periodsKeys.all, 'detail', id] as const,
}

export function usePeriods(params: PeriodListParams) {
  return useQuery({
    queryKey: periodsKeys.list(params),
    queryFn: () => periodsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function usePeriodCalendar(from: string, to: string) {
  return useQuery({
    queryKey: periodsKeys.calendar(from, to),
    queryFn: () => periodsApi.calendar(from, to),
    placeholderData: keepPreviousData,
  })
}

export function usePeriod(id: string) {
  return useQuery({
    queryKey: periodsKeys.detail(id),
    queryFn: () => periodsApi.get(id),
    enabled: Boolean(id),
  })
}

/** Save a plan (create / edit, maybe publish) or close a period. A plan moves due dates, so obligations refresh too. */
export function usePeriodWrite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (
      v:
        | { kind: 'create'; body: PlanPayload }
        | { kind: 'update'; planId: string; body: PlanPayload }
        | { kind: 'close'; id: string }
    ) =>
      v.kind === 'create'
        ? periodsApi.createPlan(v.body)
        : v.kind === 'update'
          ? periodsApi.updatePlan(v.planId, v.body)
          : periodsApi.close(v.id).then((p) => ({ period_id: p.id })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: periodsKeys.all })
      qc.invalidateQueries({ queryKey: obligationsKeys.all })
    },
  })
}

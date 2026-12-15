import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type {
  PeriodCalendar,
  PeriodDetail,
  PeriodList,
  PeriodListParams,
  PlanPayload,
} from '../model/types'

const ep = endpoints.periods

/** ງວດ ແລະກຳນົດຊຳລະ — everyone reads; plans and closing are for the administrator. */
export const periodsApi = {
  list: (params: PeriodListParams) =>
    apiClient.get<PeriodList>(`${ep.list}${toQuery(params)}`),
  calendar: (from: string, to: string) =>
    apiClient.get<PeriodCalendar>(`${ep.calendar}${toQuery({ from, to })}`),
  get: (id: string) => apiClient.get<PeriodDetail>(ep.detail(id)),
  close: (id: string) => apiClient.post<PeriodDetail>(ep.close(id), {}),
  /** Both return the plan's first period (a draft's periods are rebuilt on edit). */
  createPlan: (body: PlanPayload) =>
    apiClient.post<{ period_id: string }>(ep.plans, body),
  updatePlan: (id: string, body: PlanPayload) =>
    apiClient.patch<{ period_id: string }>(ep.plan(id), body),
}

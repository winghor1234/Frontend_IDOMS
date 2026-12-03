import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { Paginated } from '@/modules/common/model/types'
import type { RecordPaymentPayload } from '@/modules/payments/model/types'
import type {
  ObjectionPayload,
  ObligationDetail,
  ObligationListItem,
  ObligationListParams,
  ObligationStats,
  ObligationType,
  UpdateObligationPayload,
} from '../model/types'

export const obligationsApi = {
  list: (params: ObligationListParams = {}) =>
    apiClient.get<Paginated<ObligationListItem>>(
      `${endpoints.obligations.list}${toQuery(params)}`
    ),
  types: () =>
    apiClient.get<{ items: ObligationType[] }>(endpoints.obligations.types),
  stats: () => apiClient.get<ObligationStats>(endpoints.obligations.stats),
  get: (id: string) =>
    apiClient.get<ObligationDetail>(endpoints.obligations.detail(id)),
  create: (body: { project_id: string }) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.create, body),
  update: (id: string, body: UpdateObligationPayload) =>
    apiClient.patch<ObligationDetail>(endpoints.obligations.detail(id), body),
  submit: (id: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.submit(id), {}),
  approve: (id: string, comment?: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.approve(id), {
      comment,
    }),
  return: (id: string, comment: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.return(id), {
      comment,
    }),
  collect: (id: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.collect(id), {}),
  fileObjection: (id: string, body: ObjectionPayload) =>
    apiClient.post<ObligationDetail>(
      endpoints.obligations.objections(id),
      body
    ),
  escalate: (id: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.escalate(id), {}),
  recordPayment: (id: string, body: RecordPaymentPayload) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.payment(id), body),
  cancel: (id: string, reason: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.cancel(id), {
      reason,
    }),
}

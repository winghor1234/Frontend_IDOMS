import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { Paginated } from '@/modules/common/model/types'
import type { FinanceSummary, Payment, PaymentListParams } from '../model/types'

/** ການເງິນ — the verify queue, receipts and KPIs. */
export const paymentsApi = {
  list: (params: PaymentListParams = {}) =>
    apiClient.get<Paginated<Payment>>(
      `${endpoints.payments.list}${toQuery(params)}`
    ),
  summary: () => apiClient.get<FinanceSummary>(endpoints.payments.summary),
  get: (id: string) => apiClient.get<Payment>(endpoints.payments.detail(id)),
  verify: (id: string, note?: string) =>
    apiClient.post<Payment>(endpoints.payments.verify(id), { note }),
  needEvidence: (id: string, reason: string) =>
    apiClient.post<Payment>(endpoints.payments.needEvidence(id), { reason }),
}

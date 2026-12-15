import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type {
  FinanceSummary,
  PayableOption,
  Payment,
  PaymentDetail,
  PaymentFilters,
  PaymentList,
  PaymentListParams,
  RecordPaymentPayload,
  ReferenceMatch,
  ResubmitPayload,
} from '../model/types'

const ep = endpoints.payments

/** ການເງິນ — payments, receipts, the overview and finance's decisions. */
export const paymentsApi = {
  list: (params: PaymentListParams = {}) =>
    apiClient.get<PaymentList>(`${ep.list}${toQuery(params)}`),
  summary: () => apiClient.get<FinanceSummary>(ep.summary),
  get: (id: string) => apiClient.get<PaymentDetail>(ep.detail(id)),
  payable: (q?: string) =>
    apiClient.get<{ items: PayableOption[] }>(`${ep.payable}${toQuery({ q })}`),
  checkReference: (ref: string, exclude?: string) =>
    apiClient.get<ReferenceMatch>(
      `${ep.checkReference}${toQuery({ ref, exclude })}`
    ),
  /** "ບັນທຶກການຊຳລະ" lives on the obligation; it answers with the obligation. */
  record: (obligationId: string, body: RecordPaymentPayload) =>
    apiClient.post<unknown>(endpoints.obligations.payment(obligationId), body),
  verify: (id: string, note?: string) =>
    apiClient.post<Payment>(ep.verify(id), { note }),
  needEvidence: (id: string, reason: string) =>
    apiClient.post<Payment>(ep.needEvidence(id), { reason }),
  reject: (id: string, reason: string) =>
    apiClient.post<Payment>(ep.reject(id), { reason }),
  resubmit: (id: string, body: ResubmitPayload) =>
    apiClient.post<Payment>(ep.resubmit(id), body),
  exportXlsx: (filters: PaymentFilters) =>
    downloadFile(`${ep.export}${toQuery(filters)}`, 'payments.xlsx'),
}

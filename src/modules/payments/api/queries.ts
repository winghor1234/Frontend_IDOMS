import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type {
  PaymentListParams,
  RecordPaymentPayload,
  ResubmitPayload,
} from '../model/types'
import { paymentsApi } from './client'

export const paymentsKeys = {
  all: moduleKey('payments'),
  list: (params: PaymentListParams) =>
    [...paymentsKeys.all, 'list', params] as const,
  summary: () => [...paymentsKeys.all, 'summary'] as const,
  detail: (id: string) => [...paymentsKeys.all, 'detail', id] as const,
  payable: (q: string) => [...paymentsKeys.all, 'payable', q] as const,
  reference: (ref: string, exclude?: string) =>
    [...paymentsKeys.all, 'reference', ref, exclude] as const,
}

export function usePaymentQuery(id: string) {
  return useQuery({
    queryKey: paymentsKeys.detail(id),
    queryFn: () => paymentsApi.get(id),
  })
}

export function usePaymentsQuery(params: PaymentListParams, enabled = true) {
  return useQuery({
    queryKey: paymentsKeys.list(params),
    queryFn: () => paymentsApi.list(params),
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    enabled,
  })
}

export function useFinanceSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: paymentsKeys.summary(),
    queryFn: () => paymentsApi.summary(),
    staleTime: 10_000,
    enabled,
  })
}

/** "1. ພັນທະ ແລະງວດ" of the record form. */
export function usePayableQuery(q: string) {
  return useQuery({
    queryKey: paymentsKeys.payable(q),
    queryFn: () => paymentsApi.payable(q || undefined),
    placeholderData: keepPreviousData,
  })
}

/** Another payment with this bank reference (checked while typing; empty = no check). */
export function useReferenceCheck(ref: string, exclude?: string) {
  return useQuery({
    queryKey: paymentsKeys.reference(ref, exclude),
    queryFn: () => paymentsApi.checkReference(ref, exclude),
    enabled: ref.length >= 3,
    staleTime: 30_000,
  })
}

type PaymentWrite =
  | { kind: 'verify'; id: string; note?: string }
  | { kind: 'needEvidence'; id: string; reason: string }
  | { kind: 'reject'; id: string; reason: string }
  | { kind: 'resubmit'; id: string; body: ResubmitPayload }

function writePayment(v: PaymentWrite) {
  switch (v.kind) {
    case 'verify':
      return paymentsApi.verify(v.id, v.note)
    case 'needEvidence':
      return paymentsApi.needEvidence(v.id, v.reason)
    case 'reject':
      return paymentsApi.reject(v.id, v.reason)
    case 'resubmit':
      return paymentsApi.resubmit(v.id, v.body)
  }
}

/** Every payment write touches the payment AND its obligation — refresh both. */
function useRefreshPayments() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: paymentsKeys.all })
    qc.invalidateQueries({ queryKey: moduleKey('obligations') })
  }
}

/** Finance decisions and tracking's resend. */
export function usePaymentWrite() {
  return useMutation({
    mutationFn: writePayment,
    onSuccess: useRefreshPayments(),
  })
}

/** "ບັນທຶກການຊຳລະ" (it lives on the obligation route). */
export function useRecordPayment() {
  return useMutation({
    mutationFn: (v: { obligationId: string; body: RecordPaymentPayload }) =>
      paymentsApi.record(v.obligationId, v.body),
    onSuccess: useRefreshPayments(),
  })
}

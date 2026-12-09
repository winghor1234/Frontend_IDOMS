import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type { PaymentListParams } from '../model/types'
import { paymentsApi } from './client'

export const paymentsKeys = {
  all: moduleKey('payments'),
  list: (params: PaymentListParams) =>
    [...paymentsKeys.all, 'list', params] as const,
  summary: () => [...paymentsKeys.all, 'summary'] as const,
  detail: (id: string) => [...paymentsKeys.all, 'detail', id] as const,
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

/** Finance decisions touch the payment AND its obligations — refresh both. */
export function usePaymentDecision() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (
      v:
        | { id: string; kind: 'verify'; note?: string }
        | { id: string; kind: 'needEvidence'; reason: string }
    ) =>
      v.kind === 'verify'
        ? paymentsApi.verify(v.id, v.note)
        : paymentsApi.needEvidence(v.id, v.reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: paymentsKeys.all })
      qc.invalidateQueries({ queryKey: moduleKey('obligations') })
    },
  })
}

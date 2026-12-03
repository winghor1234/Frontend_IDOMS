import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { approvalsKeys } from '@/modules/approvals/api/queries'
import { paymentsKeys } from '@/modules/payments/api/queries'
import type { RecordPaymentPayload } from '@/modules/payments/model/types'
import type {
  ObjectionPayload,
  ObligationDetail,
  ObligationListParams,
  UpdateObligationPayload,
} from '../model/types'
import { obligationsApi } from './client'

export const obligationsKeys = {
  all: moduleKey('obligations'),
  lists: () => [...obligationsKeys.all, 'list'] as const,
  list: (params: ObligationListParams) =>
    [...obligationsKeys.lists(), params] as const,
  detail: (id: string) => [...obligationsKeys.all, 'detail', id] as const,
  types: () => [...obligationsKeys.all, 'types'] as const,
}

export function useObligationsQuery(
  params: ObligationListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: obligationsKeys.list(params),
    queryFn: () => obligationsApi.list(params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    enabled,
  })
}

export function useObligationQuery(id: string | undefined) {
  return useQuery({
    queryKey: obligationsKeys.detail(id ?? ''),
    queryFn: () => obligationsApi.get(id as string),
    enabled: !!id,
  })
}

export function useObligationStatsQuery(enabled = true) {
  return useQuery({
    queryKey: [...obligationsKeys.all, 'stats'] as const,
    queryFn: () => obligationsApi.stats(),
    staleTime: 15_000,
    enabled,
  })
}

export function useObligationTypesQuery() {
  return useQuery({
    queryKey: obligationsKeys.types(),
    queryFn: () => obligationsApi.types(),
    staleTime: 5 * 60_000,
  })
}

/** Every obligation write returns the fresh detail — put it straight into the cache. */
function useObligationWrite<V>(fn: (vars: V) => Promise<ObligationDetail>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (detail) => {
      qc.setQueryData(obligationsKeys.detail(detail.id), detail)
      qc.invalidateQueries({ queryKey: obligationsKeys.lists() })
      qc.invalidateQueries({ queryKey: approvalsKeys.all })
      qc.invalidateQueries({ queryKey: paymentsKeys.all })
    },
  })
}

export function useCreateObligation() {
  return useObligationWrite((projectId: string) =>
    obligationsApi.create({ project_id: projectId })
  )
}

export function useUpdateObligation(id: string) {
  return useObligationWrite((body: UpdateObligationPayload) =>
    obligationsApi.update(id, body)
  )
}

export function useObligationAction(id: string) {
  return useObligationWrite(
    (
      v:
        | { kind: 'submit' }
        | { kind: 'collect' }
        | { kind: 'escalate' }
        | { kind: 'objection'; body: ObjectionPayload }
        | { kind: 'payment'; body: RecordPaymentPayload }
        | { kind: 'cancel'; reason: string }
    ) => {
      switch (v.kind) {
        case 'submit':
          return obligationsApi.submit(id)
        case 'collect':
          return obligationsApi.collect(id)
        case 'escalate':
          return obligationsApi.escalate(id)
        case 'objection':
          return obligationsApi.fileObjection(id, v.body)
        case 'payment':
          return obligationsApi.recordPayment(id, v.body)
        case 'cancel':
          return obligationsApi.cancel(id, v.reason)
      }
    }
  )
}

export function useDecideObligation() {
  return useObligationWrite(
    (v: { id: string; decision: 'approve' | 'return'; comment?: string }) =>
      v.decision === 'approve'
        ? obligationsApi.approve(v.id, v.comment)
        : obligationsApi.return(v.id, v.comment ?? '')
  )
}

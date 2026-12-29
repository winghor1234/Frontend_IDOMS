import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import { approvalsKeys } from '@/modules/approvals/api/queries'
import { type DecisionInput, sendDecision } from '@/modules/common/api/decision'
import { paymentsKeys } from '@/modules/payments/api/queries'
import type {
  CreateObligationPayload,
  CycleStartPayload,
  FollowUpPayload,
  ObjectionPayload,
  ObligationDetail,
  ObligationFilters,
  ObligationListParams,
} from '../model/types'
import { obligationsApi } from './client'

export const obligationsKeys = {
  all: moduleKey('obligations'),
  lists: () => [...obligationsKeys.all, 'list'] as const,
  list: (params: ObligationListParams) =>
    [...obligationsKeys.lists(), params] as const,
  detail: (id: string) => [...obligationsKeys.all, 'detail', id] as const,
  types: () => [...obligationsKeys.all, 'types'] as const,
  terms: (
    projectId: string,
    typeId?: string,
    cycle?: CycleStartPayload | null
  ) =>
    [
      ...obligationsKeys.all,
      'terms',
      projectId,
      typeId ?? null,
      cycle ?? null,
    ] as const,
  summary: (filters: ObligationFilters) =>
    [...obligationsKeys.lists(), 'summary', filters] as const,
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

/** Stage-tab counts and the found total of the list page. */
export function useObligationSummary(filters: ObligationFilters) {
  return useQuery({
    queryKey: obligationsKeys.summary(filters),
    queryFn: () => obligationsApi.summary(filters),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  })
}

/** The form's defaults for a business (and a type): cycle, amount, due date — from a period when one applies. */
export function useDefaultTerms(
  projectId?: string,
  typeId?: string,
  cycle?: CycleStartPayload | null
) {
  return useQuery({
    queryKey: obligationsKeys.terms(projectId ?? '', typeId, cycle),
    queryFn: () => obligationsApi.defaultTerms(projectId ?? '', typeId, cycle),
    enabled: Boolean(projectId),
    placeholderData: keepPreviousData,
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

/** The form's save: a new draft (with its evidence), or the fields of an existing one. */
export function useSaveObligation() {
  return useObligationWrite(
    (v: { id?: string; create: CreateObligationPayload }) => {
      if (!v.id) return obligationsApi.create(v.create)
      const { project_id: _p, file_ids: _f, ...fields } = v.create
      return obligationsApi.update(v.id, fields)
    }
  )
}

/** "ສົ່ງກວດກາ" of a saved draft (the id is known only after the save). */
export function useSubmitObligation() {
  return useObligationWrite((id: string) => obligationsApi.submit(id))
}

export function useObligationAction(id: string) {
  return useObligationWrite(
    (
      v:
        | { kind: 'submit' }
        | { kind: 'collect' }
        | { kind: 'escalate'; reason: string }
        | { kind: 'followUp'; body: FollowUpPayload }
        | { kind: 'objection'; body: ObjectionPayload }
        | { kind: 'cancel'; reason: string }
        | { kind: 'withdraw'; reason: string }
    ) => {
      switch (v.kind) {
        case 'submit':
          return obligationsApi.submit(id)
        case 'collect':
          return obligationsApi.collect(id)
        case 'escalate':
          return obligationsApi.escalate(id, v.reason)
        case 'followUp':
          return obligationsApi.followUp(id, v.body)
        case 'objection':
          return obligationsApi.fileObjection(id, v.body)
        case 'cancel':
          return obligationsApi.cancel(id, v.reason)
        case 'withdraw':
          return obligationsApi.withdraw(id, v.reason)
      }
    }
  )
}

/** ຫຼັກຖານປະກອບ: attach an uploaded file, or remove one while the draft can be edited. */
export function useObligationDocuments(id: string) {
  const add = useObligationWrite((v: { file_id: string; title?: string }) =>
    obligationsApi.addDocument(id, v)
  )
  const remove = useObligationWrite((docId: string) =>
    obligationsApi.removeDocument(id, docId)
  )
  return { add, remove }
}

export type { DecisionKind } from '@/modules/common/api/decision'

export function useDecideObligation() {
  return useObligationWrite((v: DecisionInput) =>
    sendDecision(obligationsApi, v)
  )
}

/** "ສົ່ງກວດກາ" for ticked drafts: one request each, so one bad row does not stop the rest. */
export function useBulkSubmit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ids: readonly string[]) => {
      const results = await Promise.allSettled(ids.map(obligationsApi.submit))
      const sent = results.filter((r) => r.status === 'fulfilled').length
      return { sent, failed: ids.length - sent }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: obligationsKeys.lists() })
      qc.invalidateQueries({ queryKey: approvalsKeys.all })
    },
  })
}

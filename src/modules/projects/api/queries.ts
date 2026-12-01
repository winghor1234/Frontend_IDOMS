import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'

import { moduleKey } from '@/core/api/query-keys'
import type { CertificateListParams } from '../model/certificate-types'
import type {
  ObjectionPayload,
  ObligationDetail,
  ObligationListParams,
  UpdateObligationPayload,
} from '../model/obligation-types'
import type {
  PaymentListParams,
  RecordPaymentPayload,
} from '../model/payment-types'
import type { CollectionParams } from '../model/report-types'
import type {
  ApprovalListParams,
  CreateProjectPayload,
  LicensePayload,
  PrimaryContactPayload,
  ProjectDetail,
  ProjectListParams,
  SchedulePayload,
  UpdateCompanyPayload,
  UpdateProjectPayload,
} from '../model/types'
import {
  approvalsApi,
  certificatesApi,
  companiesApi,
  obligationsApi,
  paymentsApi,
  projectsApi,
  reportsApi,
} from './client'

export const reportsKeys = {
  all: moduleKey('reports'),
  collection: (p: CollectionParams) =>
    [...reportsKeys.all, 'collection', p] as const,
  detail: (p: CollectionParams & { key: string }) =>
    [...reportsKeys.all, 'detail', p] as const,
}

export function useCollectionReportQuery(params: CollectionParams) {
  return useQuery({
    queryKey: reportsKeys.collection(params),
    queryFn: () => reportsApi.collection(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useCollectionDetailQuery(
  params: CollectionParams & { key: string },
  enabled = true
) {
  return useQuery({
    queryKey: reportsKeys.detail(params),
    queryFn: () => reportsApi.detail(params),
    staleTime: 30_000,
    enabled,
  })
}

export const certificatesKeys = {
  all: moduleKey('certificates'),
  list: (params: CertificateListParams) =>
    [...certificatesKeys.all, 'list', params] as const,
  ready: () => [...certificatesKeys.all, 'ready'] as const,
  summary: () => [...certificatesKeys.all, 'summary'] as const,
  detail: (id: string) => [...certificatesKeys.all, 'detail', id] as const,
}

export function useCertificatesQuery(
  params: CertificateListParams,
  enabled = true
) {
  return useQuery({
    queryKey: certificatesKeys.list(params),
    queryFn: () => certificatesApi.list(params),
    staleTime: 10_000,
    enabled,
  })
}

export function useCertificatesReadyQuery(enabled = true) {
  return useQuery({
    queryKey: certificatesKeys.ready(),
    queryFn: () => certificatesApi.ready(),
    staleTime: 10_000,
    enabled,
  })
}

export function useCertificateSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: certificatesKeys.summary(),
    queryFn: () => certificatesApi.summary(),
    staleTime: 10_000,
    enabled,
  })
}

export function useCertificateQuery(id: string) {
  return useQuery({
    queryKey: certificatesKeys.detail(id),
    queryFn: () => certificatesApi.get(id),
  })
}

/** Prepare / sign / revoke — each touches the certificate lists AND the obligation. */
export function useCertificateAction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (
      v:
        | { kind: 'issue'; obligationId: string }
        | { kind: 'sign'; id: string }
        | { kind: 'revoke'; id: string; reason: string }
    ) =>
      v.kind === 'issue'
        ? certificatesApi.issue(v.obligationId)
        : v.kind === 'sign'
          ? certificatesApi.sign(v.id)
          : certificatesApi.revoke(v.id, v.reason),
    onSuccess: (c) => {
      qc.setQueryData(certificatesKeys.detail(c.id), c)
      qc.invalidateQueries({ queryKey: certificatesKeys.all })
      qc.invalidateQueries({ queryKey: moduleKey('obligations') })
    },
  })
}

export const paymentsKeys = {
  all: moduleKey('payments'),
  list: (params: PaymentListParams) =>
    [...paymentsKeys.all, 'list', params] as const,
  summary: () => [...paymentsKeys.all, 'summary'] as const,
}

export function usePaymentsQuery(params: PaymentListParams, enabled = true) {
  return useQuery({
    queryKey: paymentsKeys.list(params),
    queryFn: () => paymentsApi.list(params),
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

export const projectsKeys = {
  all: moduleKey('projects'),
  lists: () => [...projectsKeys.all, 'list'] as const,
  list: (params: ProjectListParams) =>
    [...projectsKeys.lists(), params] as const,
  detail: (id: string) => [...projectsKeys.all, 'detail', id] as const,
  duplicates: (name: string, tin: string) =>
    [...projectsKeys.all, 'duplicates', name, tin] as const,
  approvals: (params: ApprovalListParams) =>
    [...projectsKeys.all, 'approvals', params] as const,
}

export function errorText(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback
}

// ── Reads ─────────────────────────────────────────────────────────────────

export function useProjectsQuery(
  params: ProjectListParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: projectsKeys.list(params),
    queryFn: () => projectsApi.list(params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    enabled,
  })
}

export function useProjectQuery(id: string | undefined) {
  return useQuery({
    queryKey: projectsKeys.detail(id ?? ''),
    queryFn: () => projectsApi.get(id as string),
    enabled: !!id,
  })
}

/** BU-1/BU-2 duplicate check. Runs only once the user pressed "check" (`enabled`). */
export function useDuplicatesQuery(
  name: string,
  tin: string,
  enabled: boolean
) {
  return useQuery({
    queryKey: projectsKeys.duplicates(name, tin),
    queryFn: () =>
      companiesApi.duplicates({
        name: name || undefined,
        tin: tin || undefined,
      }),
    enabled: enabled && Boolean(name || tin),
  })
}

export function useApprovalsQuery(params: ApprovalListParams, enabled = true) {
  return useQuery({
    queryKey: projectsKeys.approvals(params),
    queryFn: () => approvalsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

// ── Writes ────────────────────────────────────────────────────────────────

/** Every project write returns the fresh detail — put it straight into the cache. */
function useProjectWrite<V>(
  fn: (vars: V) => Promise<ProjectDetail>,
  successMsg?: string
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (detail) => {
      qc.setQueryData(projectsKeys.detail(detail.id), detail)
      qc.invalidateQueries({ queryKey: projectsKeys.lists() })
      qc.invalidateQueries({ queryKey: [...projectsKeys.all, 'approvals'] })
      if (successMsg) toast.success(successMsg)
    },
  })
}

export function useCreateProject() {
  return useProjectWrite((body: CreateProjectPayload) =>
    projectsApi.create(body)
  )
}

export function useUpdateProject(id: string) {
  return useProjectWrite((body: UpdateProjectPayload) =>
    projectsApi.update(id, body)
  )
}

export function usePutLicenses(id: string) {
  return useProjectWrite((licenses: LicensePayload[]) =>
    projectsApi.putLicenses(id, licenses)
  )
}

export function usePutSchedule(id: string) {
  return useProjectWrite((body: SchedulePayload) =>
    projectsApi.putSchedule(id, body)
  )
}

export function useAddDocument(id: string) {
  return useProjectWrite(
    (body: { doc_type: string; file_id: string; title?: string }) =>
      projectsApi.addDocument(id, body)
  )
}

export function useRemoveDocument(id: string) {
  return useProjectWrite((docId: string) =>
    projectsApi.removeDocument(id, docId)
  )
}

export function useSubmitProject(id: string) {
  return useProjectWrite(() => projectsApi.submit(id))
}

export function useDecideProject() {
  return useProjectWrite(
    (v: { id: string; decision: 'approve' | 'return'; comment?: string }) =>
      v.decision === 'approve'
        ? projectsApi.approve(v.id, v.comment)
        : projectsApi.return(v.id, v.comment ?? '')
  )
}

/** Company edits (section 1 company fields, section 3 contact) → refetch the project. */
export function useCompanyWrite(projectId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (
      v:
        | { kind: 'company'; companyId: string; body: UpdateCompanyPayload }
        | { kind: 'contact'; companyId: string; body: PrimaryContactPayload }
    ) =>
      v.kind === 'company'
        ? companiesApi.update(v.companyId, v.body)
        : companiesApi.setPrimaryContact(v.companyId, v.body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectsKeys.detail(projectId) })
      qc.invalidateQueries({ queryKey: projectsKeys.lists() })
    },
  })
}

// ── Obligations (ລາຍການພັນທະ) ─────────────────────────────────────────────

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
      qc.invalidateQueries({ queryKey: [...projectsKeys.all, 'approvals'] })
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

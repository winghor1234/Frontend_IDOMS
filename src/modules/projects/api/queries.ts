import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'

import { moduleKey } from '@/core/api/query-keys'
import type {
  ApprovalListParams,
  CreateProjectPayload,
  LicensePayload,
  PrimaryContactPayload,
  ProjectDetail,
  ProjectListParams,
  UpdateCompanyPayload,
  UpdateProjectPayload,
} from '../model/types'
import { approvalsApi, companiesApi, projectsApi } from './client'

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

export function useProjectsQuery(params: ProjectListParams = {}) {
  return useQuery({
    queryKey: projectsKeys.list(params),
    queryFn: () => projectsApi.list(params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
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

export function useApprovalsQuery(params: ApprovalListParams) {
  return useQuery({
    queryKey: projectsKeys.approvals(params),
    queryFn: () => approvalsApi.list(params),
    placeholderData: keepPreviousData,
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

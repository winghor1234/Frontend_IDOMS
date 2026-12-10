import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { moduleKey } from '@/core/api/query-keys'
import { approvalsKeys } from '@/modules/approvals/api/queries'
import { type DecisionInput, sendDecision } from '@/modules/common/api/decision'
import type {
  CreateProjectPayload,
  LicensePayload,
  ProjectDetail,
  ProjectListParams,
  SchedulePayload,
  UpdateProjectPayload,
} from '../model/types'
import { projectsApi } from './client'

export const projectsKeys = {
  all: moduleKey('projects'),
  lists: () => [...projectsKeys.all, 'list'] as const,
  list: (params: ProjectListParams) =>
    [...projectsKeys.lists(), params] as const,
  detail: (id: string) => [...projectsKeys.all, 'detail', id] as const,
  summary: () => [...projectsKeys.all, 'summary'] as const,
  history: (id: string) => [...projectsKeys.all, 'history', id] as const,
}

export function useProjectSummary() {
  return useQuery({
    queryKey: projectsKeys.summary(),
    queryFn: projectsApi.summary,
    staleTime: 15_000,
  })
}

export function useProjectHistory(id: string, enabled = true) {
  return useQuery({
    queryKey: projectsKeys.history(id),
    queryFn: () => projectsApi.history(id),
    enabled,
  })
}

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
      qc.invalidateQueries({ queryKey: projectsKeys.summary() })
      qc.invalidateQueries({ queryKey: projectsKeys.history(detail.id) })
      qc.invalidateQueries({ queryKey: approvalsKeys.all })
      if (successMsg) toast.success(successMsg)
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => projectsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: projectsKeys.all }),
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

/** ປິດໃຊ້ງານ (with a reason) — no new obligations until reactivated. */
export function useSuspendProject() {
  return useProjectWrite((v: { id: string; reason: string }) =>
    projectsApi.suspend(v.id, v.reason)
  )
}

/** A decision on the open registration step (from the approval desk). */
export function useDecideProject() {
  return useProjectWrite((v: DecisionInput) => sendDecision(projectsApi, v))
}

export function useReactivateProject() {
  return useProjectWrite((id: string) => projectsApi.reactivate(id))
}

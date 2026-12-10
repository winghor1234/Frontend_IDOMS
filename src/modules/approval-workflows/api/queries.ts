import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { moduleKey } from '@/core/api/query-keys'
import type { WorkflowOverview, WorkflowType } from '../model/workflow.types'
import { workflowsApi } from './client'

export const workflowKeys = {
  all: moduleKey('approval-workflows'),
  one: (type: WorkflowType) => [...workflowKeys.all, type] as const,
  options: () => [...workflowKeys.all, 'options'] as const,
}

export function useWorkflow(type: WorkflowType) {
  return useQuery({
    queryKey: workflowKeys.one(type),
    queryFn: () => workflowsApi.get(type),
  })
}

export function useWorkflowOptions(enabled: boolean) {
  return useQuery({
    queryKey: workflowKeys.options(),
    queryFn: workflowsApi.options,
    enabled,
    staleTime: 60_000,
  })
}

/** Save / discard / publish: each answers with the fresh overview, which replaces the cache. */
export function useWorkflowWrite<A>(
  type: WorkflowType,
  fn: (args: A) => Promise<WorkflowOverview>
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => qc.setQueryData(workflowKeys.one(type), data),
  })
}

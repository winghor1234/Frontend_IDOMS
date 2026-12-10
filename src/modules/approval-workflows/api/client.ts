import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import type {
  StagePayload,
  WorkflowOptions,
  WorkflowOverview,
  WorkflowType,
} from '../model/workflow.types'

const wf = endpoints.approvalWorkflows

export const workflowsApi = {
  get: (type: WorkflowType) => apiClient.get<WorkflowOverview>(wf.one(type)),
  options: () => apiClient.get<WorkflowOptions>(wf.options),
  saveDraft: (type: WorkflowType, stages: StagePayload[]) =>
    apiClient.put<WorkflowOverview>(wf.draft(type), { stages }),
  discardDraft: (type: WorkflowType) =>
    apiClient.delete<WorkflowOverview>(wf.draft(type)),
  publish: (type: WorkflowType) =>
    apiClient.post<WorkflowOverview>(wf.publish(type)),
}

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { Paginated } from '@/modules/common/model/types'
import type {
  CreateProjectPayload,
  LicensePayload,
  ProjectDetail,
  ProjectListItem,
  ProjectListParams,
  SchedulePayload,
  UpdateProjectPayload,
} from '../model/types'

/** Raw API calls. Responses are NOT enveloped — lists are `{ items, total, limit, offset }`. */
export const projectsApi = {
  list: (params: ProjectListParams = {}) =>
    apiClient.get<Paginated<ProjectListItem>>(
      `${endpoints.projects.list}${toQuery(params)}`
    ),
  get: (id: string) =>
    apiClient.get<ProjectDetail>(endpoints.projects.detail(id)),
  create: (body: CreateProjectPayload) =>
    apiClient.post<ProjectDetail>(endpoints.projects.create, body),
  update: (id: string, body: UpdateProjectPayload) =>
    apiClient.patch<ProjectDetail>(endpoints.projects.detail(id), body),
  remove: (id: string) => apiClient.delete<void>(endpoints.projects.detail(id)),
  putLicenses: (id: string, licenses: LicensePayload[]) =>
    apiClient.put<ProjectDetail>(endpoints.projects.licenses(id), { licenses }),
  putSchedule: (id: string, body: SchedulePayload) =>
    apiClient.put<ProjectDetail>(endpoints.projects.schedule(id), body),
  addDocument: (
    id: string,
    body: { doc_type: string; file_id: string; title?: string }
  ) => apiClient.post<ProjectDetail>(endpoints.projects.documents(id), body),
  removeDocument: (id: string, docId: string) =>
    apiClient.delete<ProjectDetail>(endpoints.projects.document(id, docId)),
  submit: (id: string) =>
    apiClient.post<ProjectDetail>(endpoints.projects.submit(id)),
}

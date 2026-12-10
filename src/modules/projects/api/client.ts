import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type { Paginated } from '@/modules/common/model/types'
import type {
  CreateProjectPayload,
  LicensePayload,
  ProjectDetail,
  ProjectHistoryItem,
  ProjectListItem,
  ProjectListParams,
  ProjectSummary,
  SchedulePayload,
  UpdateProjectPayload,
} from '../model/types'

const ep = endpoints.projects

/** Raw API calls. Responses are NOT enveloped — lists are `{ items, total, limit, offset }`. */
export const projectsApi = {
  list: (params: ProjectListParams = {}) =>
    apiClient.get<Paginated<ProjectListItem>>(`${ep.list}${toQuery(params)}`),
  summary: () => apiClient.get<ProjectSummary>(ep.summary),
  /** The list's filters (no paging), or only the ticked `ids`. */
  exportXlsx: (params: ProjectListParams, ids?: string[]) => {
    const { limit: _l, offset: _o, ...filters } = params
    const query = toQuery({ ...filters, ids: ids?.join(',') })
    return downloadFile(`${ep.exportXlsx}${query}`, 'businesses.xlsx')
  },
  get: (id: string) => apiClient.get<ProjectDetail>(ep.detail(id)),
  history: (id: string) =>
    apiClient.get<{ items: ProjectHistoryItem[] }>(ep.history(id)),
  create: (body: CreateProjectPayload) =>
    apiClient.post<ProjectDetail>(ep.create, body),
  update: (id: string, body: UpdateProjectPayload) =>
    apiClient.patch<ProjectDetail>(ep.detail(id), body),
  remove: (id: string) => apiClient.delete<void>(ep.detail(id)),
  putLicenses: (id: string, licenses: LicensePayload[]) =>
    apiClient.put<ProjectDetail>(ep.licenses(id), { licenses }),
  putSchedule: (id: string, body: SchedulePayload) =>
    apiClient.put<ProjectDetail>(ep.schedule(id), body),
  addDocument: (
    id: string,
    body: { doc_type: string; file_id: string; title?: string }
  ) => apiClient.post<ProjectDetail>(ep.documents(id), body),
  removeDocument: (id: string, docId: string) =>
    apiClient.delete<ProjectDetail>(ep.document(id, docId)),
  submit: (id: string) => apiClient.post<ProjectDetail>(ep.submit(id)),
  suspend: (id: string, reason: string) =>
    apiClient.post<ProjectDetail>(ep.suspend(id), { reason }),
  reactivate: (id: string) => apiClient.post<ProjectDetail>(ep.reactivate(id)),
  approve: (id: string, comment?: string) =>
    apiClient.post<ProjectDetail>(ep.approve(id), { comment }),
  return: (id: string, comment: string) =>
    apiClient.post<ProjectDetail>(ep.return(id), { comment }),
  reject: (id: string, comment: string) =>
    apiClient.post<ProjectDetail>(ep.reject(id), { comment }),
}

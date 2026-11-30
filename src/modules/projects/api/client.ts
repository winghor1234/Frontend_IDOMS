import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type {
  ApprovalListParams,
  ApprovalRequest,
  Company,
  CreateProjectPayload,
  DuplicateHit,
  LicensePayload,
  Paginated,
  PrimaryContactPayload,
  ProjectDetail,
  ProjectListItem,
  ProjectListParams,
  UpdateCompanyPayload,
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
  addDocument: (
    id: string,
    body: { doc_type: string; file_id: string; title?: string }
  ) => apiClient.post<ProjectDetail>(endpoints.projects.documents(id), body),
  removeDocument: (id: string, docId: string) =>
    apiClient.delete<ProjectDetail>(endpoints.projects.document(id, docId)),
  submit: (id: string) =>
    apiClient.post<ProjectDetail>(endpoints.projects.submit(id)),
  approve: (id: string, comment?: string) =>
    apiClient.post<ProjectDetail>(endpoints.projects.approve(id), { comment }),
  return: (id: string, comment: string) =>
    apiClient.post<ProjectDetail>(endpoints.projects.return(id), { comment }),
}

export const companiesApi = {
  duplicates: (params: { name?: string; tin?: string }) =>
    apiClient.get<{ items: DuplicateHit[] }>(
      `${endpoints.companies.duplicates}${toQuery(params)}`
    ),
  update: (id: string, body: UpdateCompanyPayload) =>
    apiClient.patch<Company>(endpoints.companies.detail(id), body),
  setPrimaryContact: (id: string, body: PrimaryContactPayload) =>
    apiClient.put<Company>(endpoints.companies.primaryContact(id), body),
}

export const approvalsApi = {
  list: (params: ApprovalListParams = {}) =>
    apiClient.get<Paginated<ApprovalRequest>>(
      `${endpoints.approvals.list}${toQuery(params)}`
    ),
}

export const filesApi = {
  upload: (file: File) => {
    const body = new FormData()
    body.append('file', file)
    return apiClient.postForm<{
      id: string
      filename: string | null
      url: string
    }>(endpoints.files.upload, body)
  },
  get: (id: string) =>
    apiClient.get<{ id: string; filename: string | null; url: string }>(
      endpoints.files.detail(id)
    ),
}

import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type {
  ComplaintDetail,
  ComplaintFilters,
  ComplaintList,
  ComplaintListParams,
  ComplaintOptions,
  ComplaintPayload,
  ComplaintReport,
  ComplaintReportSearch,
  ComplaintSummary,
  EntryPayload,
  ResolvePayload,
} from '../model/types'

const ep = endpoints.complaints

/** ຄຳຮ້ອງທຸກ (design `Cmp`). */
export const complaintsApi = {
  list: (params: ComplaintListParams) =>
    apiClient.get<ComplaintList>(`${ep.list}${toQuery(params)}`),
  exportXlsx: (params: ComplaintFilters & { ids?: string }) =>
    downloadFile(`${ep.export}${toQuery(params)}`, 'complaints.xlsx'),
  summary: () => apiClient.get<ComplaintSummary>(ep.summary),
  report: (params: ComplaintReportSearch) =>
    apiClient.get<ComplaintReport>(`${ep.report}${toQuery(params)}`),
  reportXlsx: (params: ComplaintReportSearch) =>
    downloadFile(
      `${ep.reportExport}${toQuery(params)}`,
      'complaint-report.xlsx'
    ),
  options: (q?: string) =>
    apiClient.get<ComplaintOptions>(`${ep.options}${toQuery({ q })}`),
  get: (id: string) => apiClient.get<ComplaintDetail>(ep.detail(id)),
  create: (body: ComplaintPayload) =>
    apiClient.post<ComplaintDetail>(ep.list, body),
  update: (id: string, body: ComplaintPayload) =>
    apiClient.put<ComplaintDetail>(ep.detail(id), body),
  step: (id: string, step: 'receive' | 'review' | 'start') =>
    apiClient.post<ComplaintDetail>(ep.step(id, step), {}),
  assign: (ids: string[], officer_id: string, note: string | null) =>
    apiClient.post<{ count: number }>(ep.assign, { ids, officer_id, note }),
  addEntry: (id: string, body: EntryPayload) =>
    apiClient.post<ComplaintDetail>(ep.entries(id), body),
  resolve: (id: string, body: ResolvePayload) =>
    apiClient.post<ComplaintDetail>(ep.resolve(id), body),
  reject: (id: string, reason: string) =>
    apiClient.post<ComplaintDetail>(ep.reject(id), { reason }),
  close: (id: string, note: string | null) =>
    apiClient.post<ComplaintDetail>(ep.close(id), { note }),
  link: (id: string, project_id: string) =>
    apiClient.put<ComplaintDetail>(ep.business(id), { project_id }),
  addFile: (id: string, file_id: string) =>
    apiClient.post<ComplaintDetail>(ep.files(id), { file_id }),
}

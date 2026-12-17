import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type { Paginated } from '@/modules/common/model/types'
import type {
  HistoryParams,
  ImportRow,
  ImportSummary,
  ImportType,
  Job,
  JobListItem,
  Mapping,
  RowAction,
  RowView,
} from '../model/types'

const ep = endpoints.imports

export interface RowPatch {
  fixes?: Record<string, string>
  ignored?: boolean
  action?: RowAction
}

/** ນຳເຂົ້າ Excel — upload, map, check, fix, choose, confirm; history and templates. */
export const importsApi = {
  summary: () => apiClient.get<ImportSummary>(ep.summary),
  list: (p: HistoryParams) =>
    apiClient.get<Paginated<JobListItem>>(`${ep.list}${toQuery({ ...p })}`),
  template: (type: ImportType) =>
    downloadFile(ep.template(type), `template-${type.toLowerCase()}.xlsx`),
  upload: (type: ImportType, file: File) => {
    const body = new FormData()
    body.append('type', type)
    body.append('file', file)
    return apiClient.postForm<Job>(ep.list, body)
  },
  get: (id: string) => apiClient.get<Job>(ep.job(id)),
  setMapping: (id: string, header_row: boolean, mapping: Mapping) =>
    apiClient.put<Job>(ep.mapping(id), { header_row, mapping }),
  recheck: (id: string) => apiClient.post<Job>(ep.validate(id)),
  rows: (id: string, view: RowView, limit: number, offset: number) =>
    apiClient.get<Paginated<ImportRow>>(
      `${ep.rows(id)}${toQuery({ view, limit, offset })}`
    ),
  patchRow: (id: string, rowNo: number, patch: RowPatch) =>
    apiClient.patch<{ row: ImportRow; job: Job }>(ep.row(id, rowNo), patch),
  duplicates: (id: string, action: 'SKIP' | 'UPDATE') =>
    apiClient.post<Job>(ep.duplicates(id), { action }),
  commit: (id: string) => apiClient.post<Job>(ep.commit(id), { ack: true }),
  cancel: (id: string) => apiClient.post<Job>(ep.cancel(id)),
  errorReport: (id: string, code: string) =>
    downloadFile(ep.errors(id), `${code}-errors.xlsx`),
}

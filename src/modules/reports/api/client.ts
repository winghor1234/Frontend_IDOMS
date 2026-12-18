import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type { Paginated } from '@/modules/common/model/types'
import type {
  ExportItem,
  ExportsSearch,
  ReportData,
  ReportFilters,
  ReportFormat,
  ReportKind,
} from '../model/types'

const ep = endpoints.reports

export interface NewExport {
  kind: ReportKind
  format: ReportFormat
  filters: ReportFilters
  filter_label: string
  summary: boolean
  chart: boolean
}

/** ລາຍງານ — figures per business, and the export history. */
export const reportsApi = {
  data: (f: ReportFilters) =>
    apiClient.get<ReportData>(`${ep.data}${toQuery({ ...f })}`),
  exports: (
    p: Omit<ExportsSearch, 'page'> & { limit: number; offset: number }
  ) =>
    apiClient.get<Paginated<ExportItem>>(`${ep.exports}${toQuery({ ...p })}`),
  createExport: (body: NewExport) =>
    apiClient.post<ExportItem>(ep.exports, body),
  download: (x: Pick<ExportItem, 'id' | 'file_name'>) =>
    downloadFile(ep.exportFile(x.id), x.file_name),
}

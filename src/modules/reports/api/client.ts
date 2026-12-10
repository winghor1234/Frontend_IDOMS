import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type {
  CollectionDetail,
  CollectionParams,
  CollectionReport,
} from '../model/types'

/** ລາຍງານ — collection by sector / province. */
export const reportsApi = {
  collection: (params: CollectionParams) =>
    apiClient.get<CollectionReport>(
      `${endpoints.reports.collection}${toQuery(params)}`
    ),
  detail: (params: CollectionParams & { key: string }) =>
    apiClient.get<CollectionDetail>(
      `${endpoints.reports.collectionDetail}${toQuery(params)}`
    ),
  /** Fetch the Excel file (needs the bearer token, so not a plain link) and save it. */
  downloadXlsx: (params: CollectionParams): Promise<void> =>
    downloadFile(
      `${endpoints.reports.collectionXlsx}${toQuery(params)}`,
      'report.xlsx'
    ),
}

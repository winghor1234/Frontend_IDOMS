import { apiClient } from '@/core/api/api-client'
import { buildApiUrl } from '@/core/api/build-api-url'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { tokenStorage } from '@/core/auth/token'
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
  downloadXlsx: async (params: CollectionParams): Promise<void> => {
    const token = tokenStorage.getAccessToken()
    const r = await fetch(
      buildApiUrl(`${endpoints.reports.collectionXlsx}${toQuery(params)}`),
      {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    )
    if (!r.ok) throw new Error(String(r.status))
    const name =
      /filename="([^"]+)"/.exec(
        r.headers.get('Content-Disposition') ?? ''
      )?.[1] ?? 'report.xlsx'
    const url = URL.createObjectURL(await r.blob())
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  },
}

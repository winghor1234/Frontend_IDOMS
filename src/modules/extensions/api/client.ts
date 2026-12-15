import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type {
  ExtensionDetail,
  ExtensionList,
  ExtensionListParams,
  ExtensionOption,
  ExtensionPayload,
} from '../model/types'

const ep = endpoints.extensions

/** ຄຳຮ້ອງເລື່ອນ / ຜ່ອນຜັນ — decisions go through the obligation (`obligationsApi`). */
export const extensionsApi = {
  list: (params: ExtensionListParams) =>
    apiClient.get<ExtensionList>(`${ep.list}${toQuery(params)}`),
  get: (id: string) => apiClient.get<ExtensionDetail>(ep.detail(id)),
  options: (q?: string) =>
    apiClient.get<{ items: ExtensionOption[] }>(
      `${ep.options}${toQuery({ q })}`
    ),
  create: (body: ExtensionPayload) =>
    apiClient.post<ExtensionDetail>(ep.list, body),
  submit: (id: string) => apiClient.post<ExtensionDetail>(ep.submit(id), {}),
  exportXlsx: (params: Omit<ExtensionListParams, 'limit' | 'offset'>) =>
    downloadFile(`${ep.export}${toQuery(params)}`, 'extension-requests.xlsx'),
}

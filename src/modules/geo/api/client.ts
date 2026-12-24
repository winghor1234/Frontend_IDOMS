import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { Paginated } from '@/modules/common/model/types'
import type {
  GeoArea,
  GeoAreaDetail,
  GeoAreaPayload,
  GeoCheck,
  GeoCheckParams,
  GeoLevel,
  GeoListParams,
  GeoOption,
  GeoSummary,
} from '../model/types'

/** ພູມສາດ — the province / district / village list; edits are admin-only. */
export const geoApi = {
  options: (level: GeoLevel, parentId?: string) =>
    apiClient.get<{ items: GeoOption[] }>(
      `${endpoints.geo.options}${toQuery({ level, parent_id: parentId })}`
    ),
  list: (params: GeoListParams) =>
    apiClient.get<Paginated<GeoArea>>(
      `${endpoints.geo.areas}${toQuery(params)}`
    ),
  check: (params: GeoCheckParams) =>
    apiClient.get<GeoCheck>(`${endpoints.geo.check}${toQuery(params)}`),
  nextCode: (level: GeoLevel, parentId?: string) =>
    apiClient.get<{ code: string }>(
      `${endpoints.geo.nextCode}${toQuery({ level, parent_id: parentId })}`
    ),
  summary: () => apiClient.get<GeoSummary>(endpoints.geo.summary),
  get: (id: string) => apiClient.get<GeoAreaDetail>(endpoints.geo.area(id)),
  create: (body: GeoAreaPayload) =>
    apiClient.post<GeoAreaDetail>(endpoints.geo.areas, body),
  update: (id: string, body: Partial<GeoAreaPayload>) =>
    apiClient.patch<GeoAreaDetail>(endpoints.geo.area(id), body),
  remove: (id: string) => apiClient.delete<void>(endpoints.geo.area(id)),
}

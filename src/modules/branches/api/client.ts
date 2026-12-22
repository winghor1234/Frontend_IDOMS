import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type {
  BranchCheck,
  BranchDetail,
  BranchList,
  BranchOption,
  BranchPayload,
  BranchTab,
} from '../model/types'

const e = endpoints.branches

/** ສາຂາ — the department's offices; edits are admin-only, the picker is for everyone. */
export const branchesApi = {
  list: (status: BranchTab, q?: string) =>
    apiClient.get<BranchList>(`${e.list}${toQuery({ status, q })}`),
  /** `mine` = only the branches the user may file a business under (data scope). */
  options: (mine: boolean) =>
    apiClient
      .get<{ items: BranchOption[] }>(
        `${e.options}${toQuery({ mine: mine ? 'true' : undefined })}`
      )
      .then((r) => r.items),
  check: (code: string, excludeId?: string) =>
    apiClient.get<BranchCheck>(
      `${e.check}${toQuery({ code, exclude_id: excludeId })}`
    ),
  get: (id: string) => apiClient.get<BranchDetail>(e.one(id)),
  create: (body: BranchPayload) => apiClient.post<BranchDetail>(e.list, body),
  update: (id: string, body: BranchPayload) =>
    apiClient.patch<BranchDetail>(e.one(id), body),
  remove: (id: string) => apiClient.delete<void>(e.one(id)),
  addManager: (id: string, userId: string) =>
    apiClient.post<BranchDetail>(e.managers(id), { user_id: userId }),
  removeManager: (id: string, userId: string) =>
    apiClient.delete<BranchDetail>(e.manager(id, userId)),
}

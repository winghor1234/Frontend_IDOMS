import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type { Paginated } from '@/modules/common/model/types'
import type {
  ApprovalComment,
  ApprovalDetail,
  ApprovalListParams,
  ApprovalPreview,
  ApprovalRequest,
  DecisionRow,
  HistorySearch,
} from '../model/types'

const ap = endpoints.approvals

export const HISTORY_PAGE = 50

/** The history filters as the API reads them (1-based `page` → offset). */
export function historyParams(s: HistorySearch, all = false) {
  return {
    q: s.q,
    type: s.type,
    result: s.result,
    month: s.month,
    ...(all
      ? {}
      : { limit: HISTORY_PAGE, offset: ((s.page ?? 1) - 1) * HISTORY_PAGE }),
  }
}

export const approvalsApi = {
  list: (params: ApprovalListParams = {}) =>
    apiClient.get<Paginated<ApprovalRequest>>(`${ap.list}${toQuery(params)}`),
  queue: () => apiClient.get<{ items: ApprovalRequest[] }>(ap.queue),
  detail: (id: string) => apiClient.get<ApprovalDetail>(ap.detail(id)),
  addComment: (id: string, body: string) =>
    apiClient.post<{ items: ApprovalComment[] }>(ap.comments(id), { body }),
  preview: (type: string) =>
    apiClient.get<ApprovalPreview>(`${ap.preview}${toQuery({ type })}`),
  remind: (id: string) => apiClient.post<{ notified: number }>(ap.remind(id)),
  history: (s: HistorySearch) =>
    apiClient.get<Paginated<DecisionRow>>(
      `${ap.history}${toQuery(historyParams(s))}`
    ),
  historyXlsx: (s: HistorySearch) =>
    downloadFile(
      `${ap.historyXlsx}${toQuery(historyParams(s, true))}`,
      'approval-history.xlsx'
    ),
}

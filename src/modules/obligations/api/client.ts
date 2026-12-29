import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type { Paginated } from '@/modules/common/model/types'
import type {
  CreateObligationPayload,
  CycleStartPayload,
  DefaultTerms,
  FollowUpPayload,
  ObjectionPayload,
  ObligationDetail,
  ObligationFilters,
  ObligationListItem,
  ObligationListParams,
  ObligationStats,
  ObligationSummary,
  ObligationType,
  UpdateObligationPayload,
} from '../model/types'

const ep = endpoints.obligations

export const obligationsApi = {
  list: (params: ObligationListParams = {}) =>
    apiClient.get<Paginated<ObligationListItem>>(
      `${endpoints.obligations.list}${toQuery(params)}`
    ),
  types: () =>
    apiClient.get<{ items: ObligationType[] }>(endpoints.obligations.types),
  defaultTerms: (
    projectId: string,
    typeId?: string,
    cycle?: CycleStartPayload | null
  ) =>
    apiClient.get<DefaultTerms>(
      `${ep.defaultTerms}${toQuery({
        project_id: projectId,
        obligation_type_id: typeId,
        cycle_mode: cycle?.mode,
        cycle_date: cycle?.mode === 'CUSTOM' ? cycle.date : undefined,
      })}`
    ),
  stats: () => apiClient.get<ObligationStats>(endpoints.obligations.stats),
  summary: (filters: ObligationFilters) =>
    apiClient.get<ObligationSummary>(`${ep.summary}${toQuery(filters)}`),
  /** The list's filters (every row), or only the ticked `ids`. */
  exportXlsx: (params: ObligationListParams, ids?: string[]) => {
    const { limit: _l, offset: _o, ...filters } = params
    const query = toQuery({ ...filters, ids: ids?.join(',') })
    return downloadFile(`${ep.exportXlsx}${query}`, 'obligations.xlsx')
  },
  get: (id: string) =>
    apiClient.get<ObligationDetail>(endpoints.obligations.detail(id)),
  create: (body: CreateObligationPayload) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.create, body),
  update: (id: string, body: UpdateObligationPayload) =>
    apiClient.patch<ObligationDetail>(endpoints.obligations.detail(id), body),
  submit: (id: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.submit(id), {}),
  approve: (id: string, comment?: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.approve(id), {
      comment,
    }),
  return: (id: string, comment: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.return(id), {
      comment,
    }),
  reject: (id: string, comment: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.reject(id), {
      comment,
    }),
  collect: (id: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.collect(id), {}),
  fileObjection: (id: string, body: ObjectionPayload) =>
    apiClient.post<ObligationDetail>(
      endpoints.obligations.objections(id),
      body
    ),
  /** "ຂໍທວງຂັ້ນສູງ" — the reason goes to the approvers. */
  escalate: (id: string, reason: string) =>
    apiClient.post<ObligationDetail>(ep.escalate(id), { reason }),
  /** "ບັນທຶກການຕິດຕາມ" — logs a contact; moves no status. */
  followUp: (id: string, body: FollowUpPayload) =>
    apiClient.post<ObligationDetail>(ep.followUps(id), body),
  cancel: (id: string, reason: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.cancel(id), {
      reason,
    }),
  /** "ດຶງກັບມາແກ້ໄຂ" — a request under review back to draft. */
  withdraw: (id: string, reason: string) =>
    apiClient.post<ObligationDetail>(ep.withdraw(id), { reason }),
  addDocument: (id: string, body: { file_id: string; title?: string }) =>
    apiClient.post<ObligationDetail>(ep.documents(id), body),
  removeDocument: (id: string, docId: string) =>
    apiClient.delete<ObligationDetail>(ep.document(id, docId)),
}

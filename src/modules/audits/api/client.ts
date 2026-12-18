import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type {
  AuditDetail,
  AuditHistory,
  AuditList,
  AuditListParams,
  AuditOptions,
  AuditPayload,
  AuditSummary,
  CriteriaLibrary,
  CriterionPayload,
  MarkPayload,
  Thresholds,
} from '../model/types'

const ep = endpoints.audits

/** ກວດສອບ ແລະການປະຕິບັດຕາມ (design `Aud`). */
export const auditsApi = {
  list: (params: AuditListParams) =>
    apiClient.get<AuditList>(`${ep.list}${toQuery(params)}`),
  exportXlsx: (params: Omit<AuditListParams, 'limit' | 'offset'>) =>
    downloadFile(`${ep.export}${toQuery(params)}`, 'audits.xlsx'),
  summary: (year: number) =>
    apiClient.get<AuditSummary>(`${ep.summary}${toQuery({ year })}`),
  history: (year: number, q?: string) =>
    apiClient.get<AuditHistory>(`${ep.history}${toQuery({ year, q })}`),
  historyXlsx: (year: number, q?: string) =>
    downloadFile(
      `${ep.historyExport}${toQuery({ year, q })}`,
      'audit-history.xlsx'
    ),
  options: (q?: string) =>
    apiClient.get<AuditOptions>(`${ep.options}${toQuery({ q })}`),
  get: (id: string) => apiClient.get<AuditDetail>(ep.detail(id)),
  create: (body: AuditPayload) => apiClient.post<AuditDetail>(ep.list, body),
  update: (id: string, body: AuditPayload) =>
    apiClient.put<AuditDetail>(ep.detail(id), body),
  saveMarks: (id: string, items: MarkPayload[]) =>
    apiClient.put<AuditDetail>(ep.marks(id), { items }),
  submit: (id: string, items: MarkPayload[]) =>
    apiClient.post<AuditDetail>(ep.submit(id), { items }),
  reopen: (id: string, reason: string) =>
    apiClient.post<AuditDetail>(ep.reopen(id), { reason }),
  addEvidence: (id: string, file_id: string, item_id: string | null) =>
    apiClient.post<AuditDetail>(ep.evidence(id), { file_id, item_id }),
  resolveFinding: (id: string, findingId: string) =>
    apiClient.post<AuditDetail>(ep.resolveFinding(id, findingId), {}),
  criteria: () => apiClient.get<CriteriaLibrary>(ep.criteria),
  createCriterion: (body: CriterionPayload) =>
    apiClient.post<CriteriaLibrary>(ep.criteria, body),
  updateCriterion: (id: string, body: CriterionPayload) =>
    apiClient.put<CriteriaLibrary>(ep.criterion(id), body),
  setCriterionActive: (id: string, active: boolean) =>
    apiClient.post<CriteriaLibrary>(ep.criterionActive(id), { active }),
  saveThresholds: (t: Thresholds) =>
    apiClient.put<CriteriaLibrary>(ep.settings, t),
}

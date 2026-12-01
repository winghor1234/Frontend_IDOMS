import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type {
  Certificate,
  CertificateListParams,
  CertificateReadyItem,
  CertificateSummary,
} from '../model/certificate-types'
import type {
  ObjectionPayload,
  ObligationDetail,
  ObligationListItem,
  ObligationListParams,
  ObligationStats,
  ObligationType,
  UpdateObligationPayload,
} from '../model/obligation-types'
import type {
  FinanceSummary,
  Payment,
  PaymentListParams,
  RecordPaymentPayload,
} from '../model/payment-types'
import type {
  CollectionDetail,
  CollectionParams,
  CollectionReport,
} from '../model/report-types'
import type {
  ApprovalListParams,
  ApprovalRequest,
  Company,
  CreateProjectPayload,
  DuplicateHit,
  LicensePayload,
  Paginated,
  PrimaryContactPayload,
  ProjectDetail,
  ProjectListItem,
  ProjectListParams,
  SchedulePayload,
  UpdateCompanyPayload,
  UpdateProjectPayload,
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
}

/** ໃບຢັ້ງຢືນ — ready list, prepare, sign, revoke. */
export const certificatesApi = {
  list: (params: CertificateListParams = {}) =>
    apiClient.get<Paginated<Certificate>>(
      `${endpoints.certificates.list}${toQuery(params)}`
    ),
  ready: () =>
    apiClient.get<{ items: CertificateReadyItem[] }>(
      endpoints.certificates.ready
    ),
  summary: () =>
    apiClient.get<CertificateSummary>(endpoints.certificates.summary),
  get: (id: string) =>
    apiClient.get<Certificate>(endpoints.certificates.detail(id)),
  issue: (obligationId: string) =>
    apiClient.post<Certificate>(endpoints.certificates.list, {
      obligation_id: obligationId,
    }),
  sign: (id: string) =>
    apiClient.post<Certificate>(endpoints.certificates.sign(id), {}),
  revoke: (id: string, reason: string) =>
    apiClient.post<Certificate>(endpoints.certificates.revoke(id), { reason }),
}

/** ການເງິນ — the verify queue, receipts and KPIs. */
export const paymentsApi = {
  list: (params: PaymentListParams = {}) =>
    apiClient.get<Paginated<Payment>>(
      `${endpoints.payments.list}${toQuery(params)}`
    ),
  summary: () => apiClient.get<FinanceSummary>(endpoints.payments.summary),
  verify: (id: string, note?: string) =>
    apiClient.post<Payment>(endpoints.payments.verify(id), { note }),
  needEvidence: (id: string, reason: string) =>
    apiClient.post<Payment>(endpoints.payments.needEvidence(id), { reason }),
}

/** Raw API calls. Responses are NOT enveloped — lists are `{ items, total, limit, offset }`. */
export const projectsApi = {
  list: (params: ProjectListParams = {}) =>
    apiClient.get<Paginated<ProjectListItem>>(
      `${endpoints.projects.list}${toQuery(params)}`
    ),
  get: (id: string) =>
    apiClient.get<ProjectDetail>(endpoints.projects.detail(id)),
  create: (body: CreateProjectPayload) =>
    apiClient.post<ProjectDetail>(endpoints.projects.create, body),
  update: (id: string, body: UpdateProjectPayload) =>
    apiClient.patch<ProjectDetail>(endpoints.projects.detail(id), body),
  remove: (id: string) => apiClient.delete<void>(endpoints.projects.detail(id)),
  putLicenses: (id: string, licenses: LicensePayload[]) =>
    apiClient.put<ProjectDetail>(endpoints.projects.licenses(id), { licenses }),
  putSchedule: (id: string, body: SchedulePayload) =>
    apiClient.put<ProjectDetail>(endpoints.projects.schedule(id), body),
  addDocument: (
    id: string,
    body: { doc_type: string; file_id: string; title?: string }
  ) => apiClient.post<ProjectDetail>(endpoints.projects.documents(id), body),
  removeDocument: (id: string, docId: string) =>
    apiClient.delete<ProjectDetail>(endpoints.projects.document(id, docId)),
  submit: (id: string) =>
    apiClient.post<ProjectDetail>(endpoints.projects.submit(id)),
  approve: (id: string, comment?: string) =>
    apiClient.post<ProjectDetail>(endpoints.projects.approve(id), { comment }),
  return: (id: string, comment: string) =>
    apiClient.post<ProjectDetail>(endpoints.projects.return(id), { comment }),
}

export const companiesApi = {
  duplicates: (params: { name?: string; tin?: string }) =>
    apiClient.get<{ items: DuplicateHit[] }>(
      `${endpoints.companies.duplicates}${toQuery(params)}`
    ),
  update: (id: string, body: UpdateCompanyPayload) =>
    apiClient.patch<Company>(endpoints.companies.detail(id), body),
  setPrimaryContact: (id: string, body: PrimaryContactPayload) =>
    apiClient.put<Company>(endpoints.companies.primaryContact(id), body),
}

export const approvalsApi = {
  list: (params: ApprovalListParams = {}) =>
    apiClient.get<Paginated<ApprovalRequest>>(
      `${endpoints.approvals.list}${toQuery(params)}`
    ),
}

export const filesApi = {
  upload: (file: File) => {
    const body = new FormData()
    body.append('file', file)
    return apiClient.postForm<{
      id: string
      filename: string | null
      url: string
    }>(endpoints.files.upload, body)
  },
  get: (id: string) =>
    apiClient.get<{ id: string; filename: string | null; url: string }>(
      endpoints.files.detail(id)
    ),
}

export const obligationsApi = {
  list: (params: ObligationListParams = {}) =>
    apiClient.get<Paginated<ObligationListItem>>(
      `${endpoints.obligations.list}${toQuery(params)}`
    ),
  types: () =>
    apiClient.get<{ items: ObligationType[] }>(endpoints.obligations.types),
  stats: () => apiClient.get<ObligationStats>(endpoints.obligations.stats),
  get: (id: string) =>
    apiClient.get<ObligationDetail>(endpoints.obligations.detail(id)),
  create: (body: { project_id: string }) =>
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
  collect: (id: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.collect(id), {}),
  fileObjection: (id: string, body: ObjectionPayload) =>
    apiClient.post<ObligationDetail>(
      endpoints.obligations.objections(id),
      body
    ),
  escalate: (id: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.escalate(id), {}),
  recordPayment: (id: string, body: RecordPaymentPayload) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.payment(id), body),
  cancel: (id: string, reason: string) =>
    apiClient.post<ObligationDetail>(endpoints.obligations.cancel(id), {
      reason,
    }),
}

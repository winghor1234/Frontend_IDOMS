import { apiClient } from '@/core/api/api-client'
import { buildApiUrl } from '@/core/api/build-api-url'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import { downloadFile } from '@/modules/common/api/download'
import type { Paginated } from '@/modules/common/model/types'
import type {
  Certificate,
  CertificateListParams,
  CertificateReadyItem,
  CertificateSummary,
  CertificateTab,
  PublicCertificate,
  ReadyListParams,
} from '../model/types'

const ep = endpoints.certificates

/** ໃບຢັ້ງຢືນ — ready list, issued list, issue, revoke, public check. */
export const certificatesApi = {
  list: (params: CertificateListParams = {}) =>
    apiClient.get<Paginated<Certificate>>(`${ep.list}${toQuery(params)}`),
  ready: (params: ReadyListParams = {}) =>
    apiClient.get<Paginated<CertificateReadyItem>>(
      `${ep.ready}${toQuery(params)}`
    ),
  summary: () => apiClient.get<CertificateSummary>(ep.summary),
  get: (id: string) => apiClient.get<Certificate>(ep.detail(id)),
  issue: (obligationId: string) =>
    apiClient.post<Certificate>(ep.list, { obligation_id: obligationId }),
  revoke: (id: string, reason: string) =>
    apiClient.post<Certificate>(ep.revoke(id), { reason }),
  exportXlsx: (tab: CertificateTab, q?: string) =>
    downloadFile(`${ep.export}${toQuery({ tab, q })}`, 'certificates.xlsx'),
  /** Public (no login) — plain fetch so a signed-out visitor is never sent to the login page. */
  verifyPublic: async (key: string): Promise<PublicCertificate | null> => {
    const r = await fetch(buildApiUrl(ep.verify(key)))
    if (r.status === 404 || r.status === 422) return null
    if (!r.ok) throw new Error(String(r.status))
    return r.json()
  },
}

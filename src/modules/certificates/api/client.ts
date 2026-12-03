import { apiClient } from '@/core/api/api-client'
import { buildApiUrl } from '@/core/api/build-api-url'
import { endpoints } from '@/core/api/endpoints'
import { toQuery } from '@/core/api/query-string'
import type { Paginated } from '@/modules/common/model/types'
import type {
  Certificate,
  CertificateListParams,
  CertificateReadyItem,
  CertificateSummary,
  PublicCertificate,
} from '../model/types'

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
  /** Public (no login) — plain fetch so a signed-out visitor is never sent to the login page. */
  verifyPublic: async (token: string): Promise<PublicCertificate | null> => {
    const r = await fetch(buildApiUrl(endpoints.certificates.verify(token)))
    if (r.status === 404 || r.status === 422) return null
    if (!r.ok) throw new Error(String(r.status))
    return r.json()
  },
}

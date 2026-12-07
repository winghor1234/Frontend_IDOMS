import type { SortOrder } from '@/modules/common/hooks/use-list-controls'

export const CERTIFICATE_STATUSES = [
  'DRAFT',
  'PENDING_SIGN',
  'ISSUED',
  'REVOKED',
] as const
export type CertificateStatus = (typeof CERTIFICATE_STATUSES)[number]

export interface Certificate {
  id: string
  code: string
  status: CertificateStatus
  verify_token: string
  amount: string
  receipt_no: string | null
  period_start: string
  period_end: string
  prepared_by: { id: string; name: string } | null
  signed_by: { id: string; name: string } | null
  signed_at: string | null
  revoked_reason: string | null
  created_at: string
  company: { id: string; name: string; tin: string }
  project: { id: string; code: string; name: string }
  obligation: { id: string; code: string; type: string } | null
}

/** A closed obligation still without a certificate. */
export interface CertificateReadyItem {
  id: string
  code: string
  type: string
  amount: string
  closed_at: string | null
  company: { id: string; name: string }
  project: { id: string; code: string; name: string }
}

export interface CertificateSummary {
  ready: number
  pending_sign: number
  issued: number
}

export interface CertificateListParams {
  status?: CertificateStatus
  q?: string
  sort?: CertificateSortField
  order?: SortOrder
  limit?: number
  offset?: number
}

/** Must match backend `CERTIFICATE_SORT_FIELDS`. */
export const CERTIFICATE_SORT_FIELDS = [
  'created_at',
  'signed_at',
  'amount',
  'code',
  'company_name',
] as const
export type CertificateSortField = (typeof CERTIFICATE_SORT_FIELDS)[number]

export interface PublicCertificate {
  code: string
  status: CertificateStatus
  company: string
  tin: string
  project: string
  obligation: string | null
  amount: string
  period_start: string
  period_end: string
  signed_at: string | null
}

/** The URL the QR code on a printed certificate points to (public, no login). */
export const verifyUrl = (token: string): string =>
  `${window.location.origin}/verify-certificate?token=${encodeURIComponent(token)}`

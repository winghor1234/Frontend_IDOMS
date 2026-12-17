import {
  oneOf,
  searchFlag,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'

export const CERTIFICATE_STATUSES = ['ISSUED', 'REVOKED'] as const
export type CertificateStatus = (typeof CERTIFICATE_STATUSES)[number]

type Person = { id: string; name: string } | null

export interface Certificate {
  id: string
  code: string
  status: CertificateStatus
  verify_token: string
  /** Printed "ລະຫັດກວດສອບ", e.g. OTS-7K4Q-92XM. */
  verify_code: string
  amount: string
  receipt_no: string | null
  period_start: string
  period_end: string
  issued_by: Person
  issued_at: string | null
  revoked_by: Person
  revoked_at: string | null
  revoked_reason: string | null
  created_at: string
  company: { id: string; name: string; tin: string }
  project: { id: string; code: string; name: string }
  obligation: { id: string; code: string; type: string } | null
}

/** A closed obligation still without a valid certificate. */
export interface CertificateReadyItem {
  id: string
  code: string
  type: string
  /** What was paid. */
  amount: string
  closed_at: string | null
  company: { id: string; name: string; tin: string }
  project: { id: string; code: string; name: string }
  receipts: { payment_id: string; no: string }[]
}

export interface CertificateSummary {
  ready: number
  issued: number
  revoked: number
}

export interface CertificateListParams {
  status?: CertificateStatus
  q?: string
  limit?: number
  offset?: number
}

export interface ReadyListParams {
  q?: string
  limit?: number
  offset?: number
}

export interface PublicCertificate {
  code: string
  verify_code: string
  status: CertificateStatus
  company: string
  tin: string
  project: string
  obligation: string | null
  amount: string
  period_start: string
  period_end: string
  issued_at: string | null
  revoked_at: string | null
}

export const CERTIFICATE_TABS = ['ready', 'issued'] as const
export type CertificateTab = (typeof CERTIFICATE_TABS)[number]

/** `/certificates?tab&q&page` — no tab = "ພ້ອມອອກໃບຢັ້ງຢືນ". */
export interface CertificateListSearch {
  tab?: CertificateTab
  q?: string
  page?: number
}

export function parseCertificateListSearch(
  raw: Record<string, unknown>
): CertificateListSearch {
  return {
    tab: oneOf(CERTIFICATE_TABS, raw.tab),
    q: searchText(raw.q),
    page: searchPage(raw.page),
  }
}

/** `/certificates/$id?print=true` opens the print window once loaded (the list's print icon). */
export function parseCertificateDocSearch(raw: Record<string, unknown>): {
  print?: boolean
} {
  return { print: searchFlag(raw.print) }
}

/** The URL the QR code on a printed certificate points to (public, no login). */
export const verifyUrl = (token: string): string =>
  `${window.location.origin}/verify-certificate?token=${encodeURIComponent(token)}`

import type { SortOrder } from '@/modules/common/hooks/use-list-controls'
import {
  oneOf,
  searchId,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
import type { Paginated } from '@/modules/common/model/types'
import { BANKS } from '@/modules/projects/model/types'

export const PAYMENT_CHANNELS = [
  'BANK_TRANSFER',
  'CASH',
  'TAXRIS',
  'OTHER',
] as const
export type PaymentChannel = (typeof PAYMENT_CHANNELS)[number]
/** The three ways the record form offers (design `Fin` record); OTHER stays for old rows and filters. */
export const RECORD_CHANNELS = [
  'BANK_TRANSFER',
  'TAXRIS',
  'CASH',
] as const satisfies readonly PaymentChannel[]

export const PAYMENT_STATUSES = [
  'PENDING_VERIFY',
  'NEED_EVIDENCE',
  'VERIFIED',
  'REJECTED',
] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export type BankCode = (typeof BANKS)[number]

/** A payment as seen from one obligation (`amount` = the part allocated to it). */
export interface ObligationPayment {
  id: string
  code: string
  amount: string
  paid_date: string
  channel: PaymentChannel
  bank: BankCode | null
  bank_reference: string | null
  status: PaymentStatus
  receipt_no: string | null
  reject_reason: string | null
  note: string | null
  created_by: string | null
  created_at: string
}

export interface PaymentObligation {
  id: string
  code: string
  status: string
  type: string
  project: { id: string; code: string; name: string }
  /** The part of this payment that goes to the obligation. */
  amount: string
  obligation_amount: string
  waived_total: string
  paid_total: string
  balance: string
  due_date: string
  period_start: string
  period_end: string
}

export interface Payment
  extends Omit<ObligationPayment, 'created_by' | 'amount'> {
  amount: string
  recorded_by: { id: string; name: string } | null
  verified_by: { id: string; name: string } | null
  verified_at: string | null
  company: { id: string; name: string; tin: string }
  evidence: {
    file_id: string
    filename: string | null
    content_type: string | null
    size_bytes: number | null
  } | null
  obligations: PaymentObligation[]
}

export type PaymentEvent = 'RECORDED' | PaymentStatus

export interface PaymentDetail extends Payment {
  log: {
    event: PaymentEvent
    at: string
    actor: string | null
    reason: string | null
  }[]
}

export interface PaymentList extends Paginated<Payment> {
  /** Sum of every row the filters match. */
  amount: string
  counts: Partial<Record<'all' | PaymentStatus, number>>
}

export const AGING_BUCKETS = ['NOT_DUE', 'D1_30', 'D31_90', 'D90_PLUS'] as const
export type AgingBucket = (typeof AGING_BUCKETS)[number]

type Money = { amount: string; count: number }

export interface FinanceSummary {
  waiting: Money
  received: Money
  received_month: Money
  outstanding: Money
  months: { month: string; received: string; pending: string }[]
  aging: Record<AgingBucket, string>
}

export interface PayableOption {
  id: string
  code: string
  company: string
  type: string
  amount: string
  paid_total: string
  balance: string
  due_date: string
  period_start: string
  period_end: string
  /** Null when it cannot be paid ahead (not the latest cycle, …). */
  prepay: PrepayInfo | null
  /** Registration section 5 — the form's defaults. */
  terms: PayTerms
}

/** How the business said it pays (section 5); null = not set there. */
export interface PayTerms {
  channel: Exclude<PaymentChannel, 'OTHER'> | null
  bank: BankCode | null
  plan_months: number | null
}

/** "ຈ່າຍລ່ວງໜ້າ": the months offered besides this cycle, and what each next cycle owes. */
export interface PrepayInfo {
  months: number[]
  cycle_amount: string
  cycle_months: number
  /** Registration section 5 "ຮອບຊຳລະ" — the default choice. */
  plan_months: number | null
}

export interface ReferenceMatch {
  match: { id: string; code: string; company: string } | null
}

export interface PaymentFilters {
  status?: PaymentStatus
  q?: string
  channel?: PaymentChannel
  bank?: BankCode
  verified_month?: string
}

export interface PaymentListParams extends PaymentFilters {
  sort?: PaymentSortField
  order?: SortOrder
  limit?: number
  offset?: number
}

/** Must match backend `PAYMENT_SORT_FIELDS`. */
export const PAYMENT_SORT_FIELDS = [
  'created_at',
  'paid_date',
  'verified_at',
  'amount',
  'code',
  'company_name',
] as const
export type PaymentSortField = (typeof PAYMENT_SORT_FIELDS)[number]

export interface RecordPaymentPayload {
  amount?: number
  paid_date?: string
  channel: PaymentChannel
  bank?: BankCode | null
  bank_reference?: string
  evidence_file_id: string
  note?: string
  /** ຈ່າຍລ່ວງໜ້າ 6 / 12 months; omitted = this cycle only. */
  months?: number
}

export interface ResubmitPayload {
  evidence_file_id: string
  bank_reference?: string
  note?: string
}

/** `/finance/payments?tab&q&channel&bank&page`. */
export interface PaymentListSearch {
  tab?: PaymentStatus
  q?: string
  channel?: PaymentChannel
  bank?: BankCode
  page?: number
}

export function parsePaymentListSearch(
  raw: Record<string, unknown>
): PaymentListSearch {
  return {
    tab: oneOf(PAYMENT_STATUSES, raw.tab),
    q: searchText(raw.q),
    channel: oneOf(PAYMENT_CHANNELS, raw.channel),
    bank: oneOf(BANKS, raw.bank),
    page: searchPage(raw.page),
  }
}

/** `/finance/receipts?q&month&page` (`month` = YYYY-MM of issue). */
export interface ReceiptListSearch {
  q?: string
  month?: string
  page?: number
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

export function parseReceiptListSearch(
  raw: Record<string, unknown>
): ReceiptListSearch {
  const month = typeof raw.month === 'string' && MONTH.test(raw.month)
  return {
    q: searchText(raw.q),
    month: month ? (raw.month as string) : undefined,
    page: searchPage(raw.page),
  }
}

/** `/finance/record?obligation=`. */
export function parseRecordSearch(raw: Record<string, unknown>): {
  obligation?: string
} {
  return { obligation: searchId(raw.obligation) }
}

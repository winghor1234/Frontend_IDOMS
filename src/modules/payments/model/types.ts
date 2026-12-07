import type { SortOrder } from '@/modules/common/hooks/use-list-controls'
import type { BANKS } from '@/modules/projects/model/types'

export const PAYMENT_CHANNELS = [
  'BANK_TRANSFER',
  'CASH',
  'TAXRIS',
  'OTHER',
] as const
export type PaymentChannel = (typeof PAYMENT_CHANNELS)[number]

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

export interface Payment
  extends Omit<ObligationPayment, 'created_by' | 'amount'> {
  amount: string
  recorded_by: { id: string; name: string } | null
  verified_by: { id: string; name: string } | null
  verified_at: string | null
  company: { id: string; name: string; tin: string }
  obligations: {
    id: string
    code: string
    status: string
    type: string
    project: { id: string; code: string; name: string }
    amount: string
  }[]
}

export interface FinanceSummary {
  waiting: { amount: string; count: number }
  received: { amount: string; count: number }
  outstanding: { amount: string; count: number }
}

export interface PaymentListParams {
  status?: PaymentStatus
  q?: string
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
  note?: string
}

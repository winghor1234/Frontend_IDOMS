import type { ObligationStatus } from '@/modules/obligations/model/types'

export type ReportGroupBy = 'sector' | 'province'

/** Key for "province not set" (backend `NO_KEY`). */
export const NO_KEY = '-'

export interface ReportMoney {
  total: string
  paid: string
  pending: string
  outstanding: string
}

export interface CollectionGroup extends ReportMoney {
  key: string
  companies: number
  chased_companies: number
  obligations: number
}

export interface CollectionReport {
  as_of: string
  group: ReportGroupBy
  from: string | null
  to: string | null
  totals: ReportMoney & {
    companies: number
    groups: number
    obligations: number
    paid_companies: number
    chased_companies: number
  }
  groups: CollectionGroup[]
}

export interface CollectionCompany extends ReportMoney {
  company: { id: string; name: string; tin: string }
  other: string
  chased: boolean
  obligations: {
    id: string
    code: string
    type: string
    status: ObligationStatus
    amount: string
    paid: string
    last_action: string | null
    last_at: string | null
  }[]
}

export interface CollectionDetail {
  group: ReportGroupBy
  key: string
  totals: ReportMoney & { companies: number; chased_companies: number }
  companies: CollectionCompany[]
}

export interface CollectionParams {
  group: ReportGroupBy
  from?: string
  to?: string
}

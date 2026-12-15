import type { ApprovalRequest } from '@/modules/approvals/model/types'
import {
  oneOf,
  searchId,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
import type { ObligationDocument } from '@/modules/obligations/model/types'

/** Must match backend `EXTENSION_TYPES`. */
export const EXTENSION_TYPES = ['EXTENSION', 'INSTALLMENT', 'DEFERRAL'] as const
export type ExtensionType = (typeof EXTENSION_TYPES)[number]

/** Must match backend `EXTENSION_TABS`. */
export const EXTENSION_TABS = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'DRAFT',
] as const
export type ExtensionTab = (typeof EXTENSION_TABS)[number]

/** Must match backend `INSTALLMENT_PARTS`. */
export const INSTALLMENT_PARTS = [2, 3, 4, 6] as const

export interface ExtensionListItem {
  id: string
  code: string | null
  type: ExtensionType
  status: string
  tab: ExtensionTab
  company: string
  project_id: string
  obligation: { id: string; code: string; type: string; status: string }
  amount: string
  from_due_date: string | null
  new_due_date: string | null
  extra_days: number | null
  installments: number | null
  submitted_at: string | null
  created_at: string
}

export interface ExtensionList {
  items: ExtensionListItem[]
  total: number
  limit: number
  offset: number
  counts: Record<'all' | ExtensionTab, number>
}

export interface ExtensionDetail extends ExtensionListItem {
  reason: string
  decision_note: string | null
  decided_at: string | null
  decided_by: { id: string; name: string } | null
  created_by: { id: string; name: string } | null
  approval: ApprovalRequest | null
  documents: ObligationDocument[]
}

export interface ExtensionOption {
  id: string
  code: string
  company: string
  balance: string
  due_date: string
}

export interface ExtensionPayload {
  obligation_id: string
  type: ExtensionType
  new_due_date: string
  installments?: number
  reason: string
  file_ids: string[]
  submit: boolean
}

export interface ExtensionListParams {
  status?: ExtensionTab
  q?: string
  type?: ExtensionType
  limit: number
  offset: number
}

export interface ExtensionListSearch {
  tab?: ExtensionTab
  q?: string
  type?: ExtensionType
  page?: number
}

export function parseExtensionListSearch(
  raw: Record<string, unknown>
): ExtensionListSearch {
  return {
    tab: oneOf(EXTENSION_TABS, raw.tab),
    q: searchText(raw.q),
    type: oneOf(EXTENSION_TYPES, raw.type),
    page: searchPage(raw.page),
  }
}

/** `/extensions/new?obligation=` — opened from an obligation. */
export function parseExtensionNewSearch(raw: Record<string, unknown>): {
  obligation?: string
} {
  return { obligation: searchId(raw.obligation) }
}

import type { SortOrder } from '@/modules/common/hooks/use-list-controls'
import {
  oneOf,
  searchFlag,
  searchPage,
  searchText,
} from '@/modules/common/model/search-params'
import type { Company, CompanyFields } from '@/modules/companies/model/types'

export const SECTORS = [
  'ENERGY',
  'MINING',
  'FACTORY',
  'AGRICULTURE',
  'OTHER',
] as const

export type Sector = (typeof SECTORS)[number]

export const PROJECT_STATUSES = [
  'DRAFT',
  'PENDING_REVIEW',
  'RETURNED',
  'ACTIVE',
  'SUSPENDED',
  'CLOSED',
] as const

export type ProjectStatus = (typeof PROJECT_STATUSES)[number]

/** Mirrors the backend `SUBMITTABLE`: still being registered — "ສົ່ງຂໍອະນຸມັດ" sends it. */
export const SUBMITTABLE: readonly ProjectStatus[] = ['DRAFT', 'RETURNED']

export const CAPACITY_UNITS = ['MW', 'HA', 'TON_YEAR'] as const

export type CapacityUnit = (typeof CAPACITY_UNITS)[number]

export const DOCUMENT_TYPES = [
  'BUSINESS_LICENSE',
  'ECC',
  'EIA_IEE',
  'PAYMENT_SLIP',
  'GOV_RECEIPT',
  'FIELD_INSPECTION',
  'NOTICE_LETTER',
  'OTHER',
] as const

export type DocumentType = (typeof DOCUMENT_TYPES)[number]

/** The registration stepper (design `Biz`): ຄົ້ນຫາ → ກວດຂໍ້ມູນຊ້ຳ → ໂປຣໄຟລ໌ → ກວດທວນ → ສຳເລັດ. */
export const REGISTER_STEPS = [
  'search',
  'duplicates',
  'profile',
  'review',
  'done',
] as const

/** The 7 profile sections in the design's order (mirrors backend `SECTION_KEYS`). */
export const SECTION_KEYS = [
  'basic',
  'location',
  'contact',
  'legal',
  'payment',
  'notify',
  'documents',
] as const

export type SectionKey = (typeof SECTION_KEYS)[number]

/** Sections 1–5 must be complete before "ບັນທຶກ" (backend `REQUIRED_SECTIONS`). */
export const REQUIRED_SECTIONS: readonly SectionKey[] = [
  'basic',
  'location',
  'contact',
  'legal',
  'payment',
]

export interface ProjectListItem {
  id: string
  code: string
  name: string
  sector: Sector
  status: ProjectStatus
  province: string | null
  district: string | null
  latitude: string | null
  longitude: string | null
  capacity_value: string | null
  capacity_unit: CapacityUnit | null
  company: { id: string; name: string; tin: string }
  license_expiry_date: string | null
  /** ຍອດຄ້າງ: what the open obligations still owe (whole kip). */
  owed: string
  compliance: ComplianceView
  updated_at: string
}

/** ການປະຕິບັດຕາມ: this year's latest audit verdict (null = WAIT, not assessed). */
export const COMPLIANCE = ['OK', 'PARTIAL', 'NON', 'WAIT'] as const
export type Compliance = (typeof COMPLIANCE)[number]
export interface ComplianceView {
  verdict: Exclude<Compliance, 'WAIT'> | null
  score: number | null
}

/** Tab counts of the list (`GET /projects/summary`). */
export interface ProjectSummary {
  all: number
  active: number
  expiring: number
  suspended: number
  /** PENDING_REVIEW — waiting for the registration approval. */
  pending: number
  /** DRAFT + RETURNED. */
  draft: number
  /** This year's latest audit says NON. */
  non: number
}

/** One line of the "ປະຫວັດ" tab: an audited change of the project or its company. */
export interface ProjectHistoryItem {
  id: string
  entity: 'project' | 'company'
  action: string
  summary_key: string | null
  fields: string[]
  reason: string | null
  actor_name: string | null
  at: string
}

export interface ProjectLicense {
  id: string
  type: string
  number: string
  issued_by: string | null
  issued_date: string | null
  expiry_date: string | null
}

export interface ProjectDocument {
  id: string
  doc_type: DocumentType
  title: string | null
  file_id: string
  filename: string | null
  content_type: string | null
  size_bytes: number | null
  created_at: string
}

export const FREQUENCIES = ['MONTHLY', 'QUARTERLY', 'YEARLY'] as const

export const CALC_METHODS = ['AUTO', 'MANUAL'] as const

export const PAY_CHANNELS = ['BANK_TRANSFER', 'TAXRIS', 'CASH'] as const

export const NOTIFY_DAYS = [30, 15, 7] as const

export const NOTIFY_CHANNELS = ['EMAIL', 'SMS', 'WHATSAPP', 'APP'] as const

export const PLAN_MONTHS = [1, 6, 12] as const

export const PAY_METHODS = ['CASH', 'ONLINE'] as const

export const BANKS = ['BCEL', 'LDB', 'ST_BANK', 'JDB'] as const

/** Sections 5 + 6 — the project's registration obligation schedule. */
export interface ProjectSchedule {
  id: string
  frequency: (typeof FREQUENCIES)[number]
  calc_method: (typeof CALC_METHODS)[number] | null
  amount: string
  pay_channel: (typeof PAY_CHANNELS)[number] | null
  notify_days: (typeof NOTIFY_DAYS)[number] | null
  notify_channels: Array<(typeof NOTIFY_CHANNELS)[number]>
  plan_months: (typeof PLAN_MONTHS)[number] | null
  pay_method: (typeof PAY_METHODS)[number] | null
  bank: (typeof BANKS)[number] | null
  /** Automatic cycles on (not paused). */
  auto_generate: boolean
  /** First day of the next automatic cycle; null until the first obligation is approved. */
  next_cycle_start: string | null
  /** ວັນເລີ່ມນັບງວດ fixed by the first approved obligation (null = calendar cycles / not started). */
  cycle_start: { mode: 'APPROVAL' | 'CUSTOM'; date: string } | null
  /** Automatic cycles stop before this day: business licence expiry or project end. */
  stop: { date: string; reason: 'LICENSE' | 'PROJECT_END' } | null
  /** The next cycle would start on / after the stop: nothing more is created until it moves. */
  stopped: boolean
}

export type SchedulePayload = Partial<
  Omit<
    ProjectSchedule,
    'id' | 'amount' | 'next_cycle_start' | 'cycle_start' | 'stop' | 'stopped'
  >
> & {
  amount?: number
}

export interface ProjectDetail {
  id: string
  code: string
  name: string
  sector: Sector
  status: ProjectStatus
  capacity_value: string | null
  capacity_unit: CapacityUnit | null
  province_id: string | null
  district_id: string | null
  village_id: string | null
  province: string | null
  district: string | null
  village: string | null
  address: string | null
  latitude: string | null
  longitude: string | null
  start_date: string | null
  end_date: string | null
  description: string | null
  special_conditions: string | null
  approved_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  company: Company
  licenses: ProjectLicense[]
  documents: ProjectDocument[]
  schedule: ProjectSchedule | null
  owed: string
  compliance: ComplianceView
  /** Open complaints about this business. */
  open_complaints: number
  suspended_reason: string | null
  suspended_at: string | null
  sections: Record<SectionKey, boolean>
  missing_sections: SectionKey[]
  editable: boolean
  /** The latest registration request (null = never submitted). */
  approval: {
    request_id: string
    status: 'PENDING' | 'APPROVED' | 'RETURNED' | 'REJECTED' | 'CANCELLED'
    /** The return / reject reason. */
    comment: string | null
  } | null
}

export interface CreateProjectPayload {
  company_id?: string
  company?: CompanyFields
  sector: Sector
  name?: string
  capacity_value?: number | null
  capacity_unit?: CapacityUnit | null
}

export type UpdateProjectPayload = Partial<{
  name: string
  sector: Sector
  capacity_value: number | null
  capacity_unit: CapacityUnit | null
  province_id: string | null
  district_id: string | null
  village_id: string | null
  /** Typed village name, used only when no village is picked. */
  village: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  special_conditions: string | null
}>

export interface LicensePayload {
  type: 'CA_MOU' | 'BUSINESS_LICENSE' | 'ECC' | 'EIA' | 'IEE' | 'OTHER'
  number: string
  issued_date: string | null
  expiry_date: string | null
}

/** Must match backend `PROJECT_SORT_FIELDS`. */
export type ProjectSortField =
  | 'updated_at'
  | 'created_at'
  | 'company_name'
  | 'code'

export interface ProjectListParams {
  q?: string
  /** One status or several, comma-separated (e.g. `DRAFT,RETURNED`). */
  status?: string
  sector?: Sector
  province?: string
  company_id?: string
  expiring_within_days?: number
  compliance?: Compliance
  sort?: ProjectSortField
  order?: SortOrder
  limit?: number
  offset?: number
}

/** The list's status tabs; `all` is the default (no URL value). */
export const BIZ_TABS = [
  'all',
  'active',
  'pending',
  'expiring',
  'non',
  'suspended',
  'draft',
] as const

export type BizTab = (typeof BIZ_TABS)[number]

export const BIZ_PAGE_SIZE = 20

/** URL state of `/projects`. */
export interface BizListSearch {
  tab?: Exclude<BizTab, 'all'>
  q?: string
  province?: string
  sector?: Sector
  compliance?: Compliance
  view?: 'map'
  page?: number
  desc?: true
}

export function parseBizListSearch(
  raw: Record<string, unknown>
): BizListSearch {
  const tab = oneOf(BIZ_TABS, raw.tab)
  return {
    tab: tab === 'all' ? undefined : tab,
    q: searchText(raw.q),
    province: searchText(raw.province),
    sector: oneOf(SECTORS, raw.sector),
    compliance: oneOf(COMPLIANCE, raw.compliance),
    view: raw.view === 'map' ? 'map' : undefined,
    page: searchPage(raw.page),
    desc: searchFlag(raw.desc),
  }
}

/** URL state of the profile editor: the open section. */
export interface ProfileSearch {
  sec?: SectionKey
}

/** URL state of `/projects/register`: the draft being filled and the step after the profile. */
export interface RegisterSearch extends ProfileSearch {
  project?: string
  step?: 'review' | 'done'
}

export function parseProfileSearch(
  raw: Record<string, unknown>
): ProfileSearch {
  return { sec: oneOf(SECTION_KEYS, raw.sec) }
}

export function parseRegisterSearch(
  raw: Record<string, unknown>
): RegisterSearch {
  // The router parses `?project=4` as a number.
  const project = String(raw.project ?? '')
  return {
    ...parseProfileSearch(raw),
    project: /^\d+$/.test(project) ? project : undefined,
    step: raw.step === 'review' || raw.step === 'done' ? raw.step : undefined,
  }
}

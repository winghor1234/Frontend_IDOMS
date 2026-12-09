import type { SortOrder } from '@/modules/common/hooks/use-list-controls'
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

/** Mirrors the backend `SUBMITTABLE`: still being registered — "ບັນທຶກ" activates it. */
export const SUBMITTABLE: readonly ProjectStatus[] = [
  'DRAFT',
  'PENDING_REVIEW',
  'RETURNED',
]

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

/** The registration stepper: ຄົ້ນຫາ → ກວດຂໍ້ມູນຊ້ຳ → ໂປຣໄຟລ໌ → ສຳເລັດ. */
export const REGISTER_STEPS = [
  'search',
  'duplicates',
  'profile',
  'done',
] as const

export const SECTION_KEYS = [
  'basic',
  'location',
  'contact',
  'legal',
  'obligation',
  'documents',
  'price',
] as const

export type SectionKey = (typeof SECTION_KEYS)[number]

export const REQUIRED_SECTIONS: readonly SectionKey[] = [
  'basic',
  'location',
  'contact',
  'legal',
]

export interface ProjectListItem {
  id: string
  code: string
  name: string
  sector: Sector
  status: ProjectStatus
  province: string | null
  capacity_value: string | null
  capacity_unit: CapacityUnit | null
  company: { id: string; name: string; tin: string }
  license_expiry_date: string | null
  updated_at: string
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

/** The section-7 method a section-5 channel forces (mirrors backend `alignPayMethod`). */
export const LOCKED_METHOD: Partial<
  Record<(typeof PAY_CHANNELS)[number], (typeof PAY_METHODS)[number]>
> = { BANK_TRANSFER: 'ONLINE', CASH: 'CASH' }

export const BANKS = ['BCEL', 'LDB', 'ST_BANK', 'JDB'] as const

/** Sections 5 + 7 — the project's registration obligation schedule. */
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
}

export type SchedulePayload = Partial<
  Omit<ProjectSchedule, 'id' | 'amount' | 'next_cycle_start'>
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
  sections: Record<SectionKey, boolean>
  missing_sections: SectionKey[]
  editable: boolean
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
  status?: ProjectStatus
  sector?: Sector
  expiring_within_days?: number
  sort?: ProjectSortField
  order?: SortOrder
  limit?: number
  offset?: number
}

/**
 * Wire types of the obligation-tracking API (`/companies`, `/projects`, `/approvals`).
 * Ids are decimal strings on the wire; dates are `YYYY-MM-DD`, timestamps ISO strings.
 */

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

export interface Paginated<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

export interface CompanyContact {
  id: string
  full_name: string
  position: string | null
  phone: string | null
  whatsapp: string | null
  email: string | null
  is_primary: boolean
  receive_reminders: boolean
}

export interface CompanyProjectSummary {
  id: string
  code: string
  name: string
  sector: Sector
  status: ProjectStatus
  province: string | null
}

export interface Company {
  id: string
  tin: string
  enterprise_no: string | null
  name: string
  name_en: string | null
  address: string | null
  province: string | null
  district: string | null
  village: string | null
  phone: string | null
  email: string | null
  note: string | null
  primary_contact: CompanyContact | null
  project_count: number
}

export interface DuplicateHit extends Company {
  match: 'TIN' | 'NAME'
  projects: CompanyProjectSummary[]
}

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

export type StepRole = 'PROPOSER' | 'REVIEWER' | 'APPROVER'
export type Department = 'TRACKING' | 'INSPECTION' | 'FINANCE'
export type RequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'RETURNED'
  | 'CANCELLED'

export interface ApprovalStep {
  step_no: number
  role: StepRole
  department: Department
  decision: RequestStatus | null
  actor_id: string | null
  comment: string | null
  decided_at: string | null
}

export interface ApprovalRequest {
  id: string
  type: string
  entity_type: string
  entity_id: string
  status: RequestStatus
  current_step: number
  submitted_by: string | null
  submitted_at: string
  completed_at: string | null
  title: string | null
  ref: string | null
  steps: ApprovalStep[]
}

export interface ProjectDetail {
  id: string
  code: string
  name: string
  sector: Sector
  status: ProjectStatus
  capacity_value: string | null
  capacity_unit: CapacityUnit | null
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
  sections: Record<SectionKey, boolean>
  missing_sections: SectionKey[]
  editable: boolean
  approval: ApprovalRequest | null
  approval_history: ApprovalRequest[]
}

// ── Payloads ────────────────────────────────────────────────────────────

export interface CompanyFields {
  tin: string
  name: string
  name_en?: string
}

export interface CreateProjectPayload {
  company_id?: string
  company?: CompanyFields
  sector: Sector
  name?: string
}

export type UpdateProjectPayload = Partial<{
  name: string
  sector: Sector
  capacity_value: number | null
  capacity_unit: CapacityUnit | null
  province: string | null
  district: string | null
  village: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  special_conditions: string | null
}>

export type UpdateCompanyPayload = Partial<{
  tin: string
  name: string
  name_en: string | null
}>

export interface PrimaryContactPayload {
  full_name: string
  position: string | null
  phone: string
  whatsapp: string | null
  email: string | null
}

export interface LicensePayload {
  type: 'CA_MOU' | 'BUSINESS_LICENSE' | 'ECC' | 'EIA' | 'IEE' | 'OTHER'
  number: string
  issued_date: string | null
  expiry_date: string | null
}

export interface ProjectListParams {
  q?: string
  status?: ProjectStatus
  sector?: Sector
  expiring_within_days?: number
  limit?: number
  offset?: number
}

export interface ApprovalListParams {
  status?: RequestStatus
  type?: string
  limit?: number
  offset?: number
}

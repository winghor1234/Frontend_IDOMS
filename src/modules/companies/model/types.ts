import type { ProjectStatus, Sector } from '@/modules/projects/model/types'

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
  province_id: string | null
  district_id: string | null
  village_id: string | null
  province: string | null
  district: string | null
  village: string | null
  phone: string | null
  email: string | null
  note: string | null
  primary_contact: CompanyContact | null
  /** ສາຂາຮັບຜິດຊອບ (organizational only). */
  branch: { id: string; name: string } | null
  project_count: number
}

export interface DuplicateHit extends Company {
  match: 'TIN' | 'NAME'
  projects: CompanyProjectSummary[]
  /** Registered under another branch: no contacts / projects, cannot be opened or linked. */
  other_branch: boolean
}

export interface CompanyFields {
  tin: string
  name: string
  name_en?: string
}

export type UpdateCompanyPayload = Partial<{
  tin: string
  name: string
  name_en: string | null
  branch_id: string | null
}>

export interface PrimaryContactPayload {
  full_name: string
  position: string | null
  phone: string
  whatsapp: string | null
  email: string | null
}

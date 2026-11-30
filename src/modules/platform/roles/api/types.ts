export interface PlatformPermission {
  id: string
  code: string
  module: string | null
  description: string | null
}

export interface PlatformRole {
  id: string
  organization_id: string | null
  name: string
  description: string | null
  is_system: boolean
  /** Custom roles can be retired without deletion. System roles are always active. */
  is_active: boolean
  parent_role_id: string | null
  created_at: string
  member_count: number
  permission_codes: string[]
}

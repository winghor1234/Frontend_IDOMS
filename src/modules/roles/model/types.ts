/** A role as `/roles` returns it — system roles are global and locked, custom ones belong to the org. */
export interface Role {
  id: string
  organization_id: string | null
  name: string
  description: string | null
  is_system: boolean
  is_active: boolean
  member_count: number
  permission_codes: string[]
  created_at: string
}

export interface Permission {
  id: string
  code: string
  module: string | null
  description: string | null
}

export interface RoleMember {
  user_id: string
  name: string | null
  email: string | null
  avatar_url: string | null
}

export interface RolePayload {
  name?: string
  description?: string | null
  is_active?: boolean
  permission_codes?: string[]
}

export const ROLE_TABS = [
  'all',
  'system',
  'custom',
  'active',
  'inactive',
] as const
export type RoleTab = (typeof ROLE_TABS)[number]

export interface RoleListSearch {
  tab?: RoleTab
  q?: string
}

export interface RoleCreateSearch {
  /** Start as a copy of this role ("ສຳເນົາ"). */
  from?: string
}

export interface RoleDetailSearch {
  /** Just saved — show the "assign members next" banner. */
  saved?: boolean
}

const text = (v: unknown) =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined

export function parseRoleListSearch(
  raw: Record<string, unknown>
): RoleListSearch {
  const tab = ROLE_TABS.find((t) => t === raw.tab)
  return { tab: tab === 'all' ? undefined : tab, q: text(raw.q) }
}

export function parseRoleCreateSearch(
  raw: Record<string, unknown>
): RoleCreateSearch {
  return { from: text(raw.from) }
}

export function parseRoleDetailSearch(
  raw: Record<string, unknown>
): RoleDetailSearch {
  return { saved: raw.saved === true || raw.saved === 'true' || undefined }
}

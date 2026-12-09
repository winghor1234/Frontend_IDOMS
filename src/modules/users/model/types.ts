export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING'

/** Work units (ໜ່ວຍງານ) — a label on the account; permissions come from the role. */
export const UNITS = ['TRACKING', 'INSPECTION', 'FINANCE', 'OFFICE'] as const
export type Unit = (typeof UNITS)[number]

/** A staff member as `/users` returns it (`id` is the USER id). */
export interface Member {
  id: string
  email: string | null
  username: string | null
  name: string | null
  phone: string | null
  avatar_url: string | null
  status: MemberStatus
  last_login_at: string | null
  mfa_enabled: boolean
  must_change_password: boolean
  /** May the caller change this person's username / email / password / 2FA. */
  can_manage_credentials: boolean
  member_id: string
  role: { id: string; name: string; is_system: boolean } | null
  role_id: string | null
  is_owner: boolean
  created_at: string
  updated_at: string
  invited_at: string
  invitation_expires_at: string | null
  accepted_at: string | null
  last_active_at: string | null
  staff_id: string | null
  staff_title: string | null
  staff_note: string | null
  unit: Unit | null
  status_reason: string | null
}

export interface UserStats {
  total: number
  active: number
  inactive: number
  suspended: number
  pending: number
  mfa_enabled: number
  mfa_off: number
  invite_expired: number
}

export interface Session {
  id: string
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED'
  created_at: string
  last_active_at: string | null
  device: { label: string }
  network: { label: string; location: string | null; ip_address: string | null }
}

export interface UsernameAvailability {
  username: string
  available: boolean
  reason: string | null
  suggestion: string | null
}

export interface InviteIssued {
  user: { id: string }
  credential: 'invite' | 'password'
  invite_url: string | null
  invite_emailed: boolean
}

export interface ResetIssued {
  reset_url: string | null
  emailed: boolean
}

export const USER_TABS = [
  'all',
  'active',
  'pending',
  'inactive',
  'suspended',
] as const
export type UserTab = (typeof USER_TABS)[number]

export const ATTENTION = ['mfa_off', 'invite_expired'] as const
export type Attention = (typeof ATTENTION)[number]

export interface UserListSearch {
  tab?: UserTab
  q?: string
  role?: string
  attention?: Attention
  page?: number
}

export interface UserListParams {
  limit: number
  offset: number
  search?: string
  status?: MemberStatus
  role_id?: string
  attention?: Attention
}

export const DETAIL_TABS = ['overview', 'access', 'security'] as const
export type DetailTab = (typeof DETAIL_TABS)[number]

export interface UserDetailSearch {
  tab?: DetailTab
}

const text = (v: unknown) =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined

const oneOf = <T extends string>(list: readonly T[], v: unknown) =>
  list.find((x) => x === v)

export function parseUserListSearch(
  raw: Record<string, unknown>
): UserListSearch {
  const tab = oneOf(USER_TABS, raw.tab)
  const page = Number(raw.page)
  return {
    tab: tab === 'all' ? undefined : tab,
    q: text(raw.q),
    role: text(raw.role),
    attention: oneOf(ATTENTION, raw.attention),
    page: Number.isInteger(page) && page > 0 ? page : undefined,
  }
}

export function parseUserDetailSearch(
  raw: Record<string, unknown>
): UserDetailSearch {
  const tab = oneOf(DETAIL_TABS, raw.tab)
  return { tab: tab === 'overview' ? undefined : tab }
}

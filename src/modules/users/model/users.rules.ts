import type { Member, MemberStatus, Unit, UserTab } from './types'

/** What the list shows: the backend status, with an outstanding invite split by expiry. */
export type ShownStatus =
  | 'active'
  | 'invited'
  | 'inviteExpired'
  | 'inactive'
  | 'suspended'

export function shownStatus(m: Member, now = new Date()): ShownStatus {
  if (m.status === 'PENDING')
    return m.invitation_expires_at && new Date(m.invitation_expires_at) < now
      ? 'inviteExpired'
      : 'invited'
  return m.status.toLowerCase() as Exclude<
    ShownStatus,
    'invited' | 'inviteExpired'
  >
}

export const TAB_STATUS: Record<UserTab, MemberStatus | undefined> = {
  all: undefined,
  active: 'ACTIVE',
  pending: 'PENDING',
  inactive: 'INACTIVE',
  suspended: 'SUSPENDED',
}

/**
 * Status cannot be changed for yourself, and the owner is never switched off — both are
 * refused by the backend, so the menu disables them with a reason.
 */
export function statusLock(
  m: Member,
  selfId?: string
): 'self' | 'owner' | null {
  if (m.id === selfId) return 'self'
  return m.is_owner ? 'owner' : null
}

export type RowAction = 'resend' | 'lift' | 'activate' | 'open'

/** The one button on a list row (design): what this account needs next. */
export function rowAction(m: Member): RowAction {
  const s = shownStatus(m)
  if (s === 'invited' || s === 'inviteExpired') return 'resend'
  if (s === 'suspended') return 'lift'
  return s === 'inactive' ? 'activate' : 'open'
}

export type DetailAction = 'resend' | 'activate' | 'deactivate' | 'reset'

/** The primary button on the detail header. */
export function detailAction(m: Member, selfId?: string): DetailAction {
  const s = shownStatus(m)
  if (s === 'invited' || s === 'inviteExpired') return 'resend'
  if (s === 'inactive') return 'activate'
  return s === 'active' && !statusLock(m, selfId) ? 'deactivate' : 'reset'
}

export const initialOf = (m: Pick<Member, 'name' | 'username' | 'email'>) =>
  (m.name || m.username || m.email || '?').slice(0, 1).toUpperCase()

export const displayName = (m: Pick<Member, 'name' | 'username' | 'email'>) =>
  m.name || m.username || m.email || '—'

export interface UserDraft {
  name: string
  username: string
  email: string
  phone: string
  unit: Unit | ''
  /** Branch id, '' = none. */
  branch_id: string
  role_id: string
  method: 'link' | 'password'
  password: string
  password2: string
}

export const EMPTY_DRAFT: UserDraft = {
  name: '',
  username: '',
  email: '',
  phone: '',
  unit: '',
  branch_id: '',
  role_id: '',
  method: 'link',
  password: '',
  password2: '',
}

export function draftOf(m: Member): UserDraft {
  return {
    ...EMPTY_DRAFT,
    name: m.name ?? '',
    username: m.username ?? '',
    email: m.email ?? '',
    phone: m.phone ?? '',
    unit: m.unit ?? '',
    branch_id: m.branch?.id ?? '',
    role_id: m.role_id ?? '',
  }
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export const MIN_PASSWORD = 8

export const badEmail = (email: string) =>
  Boolean(email.trim()) && !EMAIL.test(email.trim())

export type UserProblem =
  | 'name'
  | 'username'
  | 'usernameTaken'
  | 'contact'
  | 'emailFormat'
  | 'role'
  | 'password'
  | 'linkEmail'

/** What still blocks saving, in the order the design lists it. */
export function userProblems(
  d: UserDraft,
  opts: { creating: boolean; usernameTaken: boolean }
): UserProblem[] {
  const out: UserProblem[] = []
  if (!d.name.trim()) out.push('name')
  if (!d.username.trim()) out.push('username')
  else if (opts.usernameTaken) out.push('usernameTaken')
  if (!d.email.trim() && !d.phone.trim()) out.push('contact')
  if (badEmail(d.email)) out.push('emailFormat')
  if (!d.role_id) out.push('role')
  if (opts.creating && d.method === 'password') {
    if (d.password.length < MIN_PASSWORD || d.password !== d.password2)
      out.push('password')
  }
  if (opts.creating && d.method === 'link' && !d.email.trim())
    out.push('linkEmail')
  return out
}

const EDITABLE = [
  'name',
  'username',
  'email',
  'phone',
  'unit',
  'branch_id',
  'role_id',
] as const

export const changedFields = (base: UserDraft, d: UserDraft) =>
  EDITABLE.filter((k) => base[k].trim() !== d[k].trim())

const orNull = (v: string) => v.trim() || null

/** POST /users/invite body — a setup link (emailed) or a password the admin sets now. */
export function invitePayload(d: UserDraft) {
  const link = d.method === 'link'
  return {
    name: d.name.trim(),
    username: orNull(d.username) ?? undefined,
    email: orNull(d.email) ?? undefined,
    role_id: d.role_id,
    unit: d.unit || null,
    branch_id: d.branch_id || null,
    credential: link ? ('invite' as const) : ('password' as const),
    ...(link
      ? { send_email: true }
      : { password: d.password, must_change_password: true }),
  }
}

/** PATCH /users/:id — only the account fields that changed. */
export function accountPatch(base: UserDraft, d: UserDraft) {
  const changed = new Set(changedFields(base, d))
  const out: Record<string, string | null> = {}
  for (const k of ['name', 'phone', 'username', 'email'] as const)
    if (changed.has(k)) out[k] = orNull(d[k])
  return out
}

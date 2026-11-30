import { normalizeUsername } from '@/shared/lib/username'

import type {
  InviteUserInput,
  PlatformMember,
  UpdateUserInput,
} from '../api/types'
import type { UserFormValues } from './user-form-schema'

/** A blank optional field travels as `null` — the API validates `''` as a value. */
function blankToNull(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function usernameOf(value: string | undefined): string | null {
  const raw = blankToNull(value)
  return raw ? normalizeUsername(raw) : null
}

/**
 * POST /users/invite from the create form. The password branch carries the password and the
 * first-sign-in flag; the link branch carries `send_email` only alongside an address, since
 * without one there is nothing to send it to.
 */
export function buildInvitePayload(values: UserFormValues): InviteUserInput {
  const email = blankToNull(values.email)
  const base = {
    email,
    username: usernameOf(values.username),
    name: values.name?.trim() || undefined,
    role_id: values.role_id,
    staff_id: blankToNull(values.staff_id),
    staff_title: blankToNull(values.staff_title),
    staff_note: blankToNull(values.staff_note),
  }
  if (values.credential === 'password') {
    return {
      ...base,
      credential: 'password',
      password: values.password,
      must_change_password: values.must_change_password,
    }
  }
  return {
    ...base,
    credential: 'invite',
    ...(email ? { send_email: values.send_email } : {}),
  }
}

/**
 * The username / email half of PATCH /users/:id — only what actually changed, compared in the
 * server's canonical form, so retyping "Noy.K" over "noy.k" is not an edit. `{}` for an account
 * this admin does not manage: the form shows those fields read-only, and they must never reach
 * the request (the server would 403 a change).
 */
export function identityChanges(
  member: Pick<PlatformMember, 'username' | 'email' | 'can_manage_credentials'>,
  values: Pick<UserFormValues, 'username' | 'email'>
): Pick<UpdateUserInput, 'username' | 'email'> {
  if (!member.can_manage_credentials) return {}
  const changes: Pick<UpdateUserInput, 'username' | 'email'> = {}
  const username = usernameOf(values.username)
  if (username !== (member.username ?? null)) changes.username = username
  const email = blankToNull(values.email)
  if (email?.toLowerCase() !== member.email?.toLowerCase())
    changes.email = email
  return changes
}

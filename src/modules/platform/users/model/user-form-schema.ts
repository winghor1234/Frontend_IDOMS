import type { TFunction } from 'i18next'
import { z } from 'zod'

import {
  passwordFormShape,
  passwordsMatch,
} from '@/modules/platform/auth/lib/password-form-schema'
import { isValidUsername } from '@/shared/lib/username'

import type { PlatformMember } from '../api/types'

/**
 * Shared schema for the full-page user create and edit flows: a single schema factory keyed by
 * form mode.
 *
 * Sign-in identity is a username, an email, or both — at least one, the backend's own rule.
 * Both are validated only where they are editable (`identityEditable`): always on create, and on
 * edit only for an account this admin manages (`can_manage_credentials`). Otherwise the form
 * shows them read-only and the edit page never sends them.
 *
 * `credential` … `send_email` are the create form's "How will they sign in?" block. The password
 * pair reuses the auth pages' own rules (`passwordFormShape`), so the checklist `PasswordFields`
 * draws and the gate that blocks submit cannot disagree; those two messages are i18n KEYS that
 * `PasswordFields` translates itself, unlike the rest, which are translated here.
 *
 * `t` is threaded in so the validation messages localize with the rest of the form (the schema
 * is rebuilt in a `useMemo` keyed on the translator).
 */
export function buildUserFormSchema(
  mode: 'create' | 'edit',
  {
    identityEditable = mode === 'create',
    t,
  }: { identityEditable?: boolean; t: TFunction }
) {
  return z
    .object({
      username: z.string().optional(),
      email: z.string().optional(),
      name: z.string().optional(),
      phone: z.string().optional(),
      role_id: z.string().min(1, t('users.form.errRole')),
      role_expires_at: z.string().optional(),
      staff_id: z.string().optional(),
      staff_title: z.string().optional(),
      staff_note: z.string().optional(),
      credential: z.enum(['invite', 'password']),
      password: z.string(),
      confirm: z.string(),
      must_change_password: z.boolean(),
      send_email: z.boolean(),
    })
    .superRefine((v, ctx) => {
      const issues = [
        ...(identityEditable ? signInIdIssues(v, t) : []),
        ...(mode === 'create' && v.credential === 'password'
          ? passwordIssues(v)
          : []),
      ]
      for (const issue of issues) ctx.addIssue({ code: 'custom', ...issue })
    })
}

export type UserFormValues = z.infer<ReturnType<typeof buildUserFormSchema>>

type Issue = { path: string[]; message: string }

const EMAIL = z.email()
const PASSWORD_PAIR = z
  .object(passwordFormShape)
  .refine(passwordsMatch.check, passwordsMatch.options)

function signInIdIssues(
  v: { username?: string; email?: string },
  t: TFunction
): Issue[] {
  const username = v.username?.trim() ?? ''
  const email = v.email?.trim() ?? ''
  if (!username && !email) {
    return [
      { path: ['username'], message: t('users.signIn.errors.usernameOrEmail') },
    ]
  }
  const issues: Issue[] = []
  if (username && !isValidUsername(username)) {
    issues.push({
      path: ['username'],
      message: t('users.signIn.errors.usernameFormat'),
    })
  }
  if (email && !EMAIL.safeParse(email).success) {
    issues.push({ path: ['email'], message: t('users.form.errEmailInvalid') })
  }
  return issues
}

function passwordIssues(v: { password: string; confirm: string }): Issue[] {
  const result = PASSWORD_PAIR.safeParse({
    password: v.password,
    confirm: v.confirm,
  })
  if (result.success) return []
  return result.error.issues.map((i) => ({
    path: i.path.map(String),
    message: i.message,
  }))
}

/**
 * Seed values: the member's own on edit, blanks on create. A new member defaults to a setup
 * link, and — should the admin switch to a password — to "change it at first sign-in".
 */
export function userFormDefaults(
  member?: PlatformMember | null
): UserFormValues {
  return {
    username: member?.username ?? '',
    email: member?.email ?? '',
    name: member?.name ?? '',
    phone: member?.phone ?? '',
    role_id: member?.role?.id ?? '',
    role_expires_at: member?.role_expires_at
      ? member.role_expires_at.slice(0, 10)
      : '',
    staff_id: member?.staff_id ?? '',
    staff_title: member?.staff_title ?? '',
    staff_note: member?.staff_note ?? '',
    credential: 'invite',
    password: '',
    confirm: '',
    must_change_password: true,
    send_email: true,
  }
}

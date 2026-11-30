import { z } from 'zod'

import {
  passwordFormShape,
  passwordsMatch,
} from '@/modules/platform/auth/lib/password-form-schema'

/**
 * "Set password" for a member this admin manages: the auth pages' own password + confirm
 * rules (the tenant policy the server enforces), plus whether the person must replace it at
 * their next sign-in — on by default, since the admin now knows it.
 */
export const setPasswordSchema = z
  .object({ ...passwordFormShape, must_change_password: z.boolean() })
  .refine(passwordsMatch.check, passwordsMatch.options)

export type SetPasswordValues = z.infer<typeof setPasswordSchema>

export const setPasswordDefaults: SetPasswordValues = {
  password: '',
  confirm: '',
  must_change_password: true,
}

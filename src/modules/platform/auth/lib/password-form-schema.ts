import { z } from 'zod'

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@/modules/platform/auth/lib/password-rules'

/**
 * The "choose a password + confirm it" half of every credential form, mirroring the
 * backend policy in `auth.schema.ts`.
 *
 * Exported as a SHAPE rather than a finished schema because `.extend()` is unavailable
 * once `.refine()` has run — a page that needs extra fields spreads this into its own
 * `z.object({...})` and then applies `passwordsMatch`.
 *
 * Messages are i18n KEYS, resolved through `t()` at render time.
 */
export const passwordFormShape = {
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, 'authShared.errors.tooShort')
    .max(PASSWORD_MAX_LENGTH, 'authShared.errors.tooLong')
    .refine(
      (v) => /[A-Za-z]/.test(v) && /\d/.test(v),
      'authShared.errors.letterAndDigit'
    ),
  confirm: z.string().min(1, 'authShared.errors.confirmRequired'),
}

/** Cross-field check, applied after the object is assembled. */
export const passwordsMatch = {
  check: (d: { password: string; confirm: string }) => d.password === d.confirm,
  // Mutable `path` on purpose — zod's refine options type rejects a readonly tuple.
  options: {
    message: 'authShared.errors.mismatch',
    path: ['confirm'] as PropertyKey[],
  },
}

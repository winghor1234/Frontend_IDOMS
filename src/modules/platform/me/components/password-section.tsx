import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Lock } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'

import { ApiError } from '@/core/api/api-error'
import { endpoints } from '@/core/api/endpoints'
import { PasswordStrengthMeter } from '@/modules/platform/auth/components/password-strength-meter'
import { applyNewPasswordRejection } from '@/modules/platform/auth/lib/login-error'
import {
  passwordFormShape,
  passwordsMatch,
} from '@/modules/platform/auth/lib/password-form-schema'
import { postSensitive } from '@/modules/platform/me/api/me-request'
import { meKeys } from '@/modules/platform/me/api/queries'
import type { ChangePasswordResult } from '@/modules/platform/me/api/types'
import { SectionCard } from '@/shared/components/layout/section-card'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

// The new password gets the tenant policy every credential page uses (`passwordFormShape`:
// 8–128 characters with a letter and a digit — the first-sign-in gate's too). Its messages
// are i18n keys, resolved where they render.
const schema = z
  .object({
    current_password: z.string().min(1, 'modules.me.common.required'),
    ...passwordFormShape,
  })
  .refine(passwordsMatch.check, passwordsMatch.options)

type FormValues = z.infer<typeof schema>

function passwordErrorMessage(e: unknown, k: (key: string) => string): string {
  if (ApiError.isApiError(e)) {
    if (e.status === 401) return k('common.wrongPassword')
    if (e.status === 400) return k('password.noPassword')
    if (e.status === 429) return k('common.tooMany')
    return e.errorDetail
  }
  return e instanceof Error ? e.message : k('password.fail')
}

export function PasswordSection() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.me' })
  const qc = useQueryClient()
  const rulesId = useId()
  const [revokeOthers, setRevokeOthers] = useState(true)
  const [pending, setPending] = useState(false)
  const { register, handleSubmit, reset, watch, setError, formState } =
    useForm<FormValues>({
      resolver: zodResolver(schema),
      defaultValues: { current_password: '', password: '', confirm: '' },
    })

  const newPassword = watch('password')
  // Zod's messages are i18n keys; the server's rejection (type `server`) is already text.
  const passwordIssue = formState.errors.password
  const passwordError = !passwordIssue?.message
    ? null
    : passwordIssue.type === 'server'
      ? passwordIssue.message
      : t(passwordIssue.message)
  const confirmErrorKey = formState.errors.confirm?.message

  async function onSubmit(values: FormValues) {
    setPending(true)
    try {
      const res = await postSensitive<ChangePasswordResult>(
        endpoints.me.changePassword,
        {
          current_password: values.current_password,
          new_password: values.password,
          revoke_other_sessions: revokeOthers,
        }
      )
      qc.invalidateQueries({ queryKey: meKeys.sessions() })
      const n = res?.revoked_sessions ?? 0
      toast.success(
        revokeOthers && n > 0
          ? k('password.changedOthers', { n })
          : k('password.changed')
      )
      reset()
    } catch (e) {
      // The server turning down the new password is about that field, so it goes under it.
      if (!applyNewPasswordRejection(e, setError)) {
        toast.error(passwordErrorMessage(e, k))
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <SectionCard
      icon={<Lock />}
      title={k('password.title')}
      description={k('password.desc')}
    >
      <div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pw-old">{k('common.currentPassword')}</Label>
            <Input
              id="pw-old"
              type="password"
              autoComplete="current-password"
              {...register('current_password')}
            />
            {formState.errors.current_password && (
              <p className="text-xs text-destructive">
                {t(formState.errors.current_password.message ?? '')}
              </p>
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pw-new">{k('password.newPassword')}</Label>
              <Input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                aria-describedby={rulesId}
                {...register('password')}
              />
              {passwordError && (
                <p className="text-xs text-destructive">{passwordError}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pw-confirm">{k('password.confirm')}</Label>
              <Input
                id="pw-confirm"
                type="password"
                autoComplete="new-password"
                {...register('confirm')}
              />
              {confirmErrorKey && (
                <p className="text-xs text-destructive">{t(confirmErrorKey)}</p>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <PasswordStrengthMeter
              value={newPassword ?? ''}
              rulesId={rulesId}
            />
          </div>

          <label
            htmlFor="pw-revoke-others"
            className="flex items-center gap-2 text-sm"
          >
            <Checkbox
              id="pw-revoke-others"
              checked={revokeOthers}
              onCheckedChange={(c) => setRevokeOthers(c === true)}
            />
            {k('password.revokeOthers')}
          </label>

          <div className="flex justify-end">
            <Button type="submit" disabled={pending} isLoading={pending}>
              {k('password.submit')}
            </Button>
          </div>
        </form>
      </div>
    </SectionCard>
  )
}

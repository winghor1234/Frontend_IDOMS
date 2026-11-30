import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowLeft,
  Ban,
  Clock,
  KeyRound,
  LinkIcon,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'

import { AuthLayout } from '@/app/layouts/auth-layout'
import { ApiError } from '@/core/api/api-error'
import { authStore } from '@/core/auth/auth-store'
import { useResetPasswordMutation } from '@/modules/platform/auth/api/mutations'
import { AuthShell } from '@/modules/platform/auth/components/auth-shell'
import { AuthStatusCard } from '@/modules/platform/auth/components/auth-status-card'
import { PasswordFields } from '@/modules/platform/auth/components/password-fields'
import {
  passwordFormShape,
  passwordsMatch,
} from '@/modules/platform/auth/lib/password-form-schema'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

const schema = z
  .object(passwordFormShape)
  .refine(passwordsMatch.check, passwordsMatch.options)

type FormValues = z.infer<typeof schema>

/** Terminal states — nothing left to submit, only a way back to sign-in. */
type DeadEnd = 'expired' | 'inactive'

/**
 * The server collapses invalid / expired / already-used into a single 400 on purpose
 * (the token is the credential, so anything finer is an oracle), which is why there is
 * one "no longer valid" state rather than three. 403 is the separate, actionable case:
 * the link is fine but the account is deactivated or suspended.
 */
function resolveDeadEnd(e: unknown): DeadEnd | null {
  if (!ApiError.isApiError(e)) return null
  if (e.status === 400) return 'expired'
  if (e.status === 403) return 'inactive'
  return null
}

export function ResetPasswordPage({ token }: { token?: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const reset = useResetPasswordMutation()
  const [deadEnd, setDeadEnd] = useState<DeadEnd | null>(null)

  const { register, handleSubmit, formState, watch } = useForm<FormValues>({
    resolver: zodResolver(schema),
    // The rule checklist has to light up as the user types, not after a failed submit.
    mode: 'onChange',
    defaultValues: { password: '', confirm: '' },
  })

  // Red rings wait until the field is left (or submit is attempted) — otherwise every
  // password looks invalid halfway through being typed.
  const showPasswordError =
    Boolean(formState.errors.password) &&
    (formState.touchedFields.password === true || formState.isSubmitted)
  const showConfirmError =
    Boolean(formState.errors.confirm) &&
    (formState.touchedFields.confirm === true || formState.isSubmitted)

  async function onSubmit(values: FormValues) {
    if (!token) return
    try {
      await reset.mutateAsync({ token, newPassword: values.password })
      toast.success(t('resetPassword.success'))
      // The server revoked every session, so any tokens this browser still holds are
      // dead. Clearing them locally matters: otherwise the `_guest` guard sees a stale
      // access token and bounces the redirect below straight back to /dashboard.
      // `authStore.logout()` (not `authService.logout()`) — there is no live session to
      // POST to any more.
      authStore.getState().logout()
      void navigate({ to: '/login' })
    } catch (err) {
      const dead = resolveDeadEnd(err)
      if (dead) {
        setDeadEnd(dead)
        return
      }
      toast.error(
        err instanceof Error ? err.message : t('resetPassword.failedGeneric')
      )
    }
  }

  let body: React.ReactNode
  if (deadEnd === 'inactive') {
    body = (
      <AuthStatusCard
        icon={<Ban />}
        title={t('resetPassword.inactiveTitle')}
        description={t('resetPassword.inactiveHint')}
      />
    )
  } else if (deadEnd === 'expired') {
    body = (
      <AuthStatusCard
        icon={<Clock />}
        title={t('resetPassword.expiredTitle')}
        description={t('resetPassword.expiredHint')}
      />
    )
  } else if (!token) {
    body = (
      <AuthStatusCard
        icon={<LinkIcon />}
        title={t('resetPassword.missingTitle')}
        description={t('resetPassword.missingHint')}
      />
    )
  } else {
    body = (
      <AuthShell>
        <Card className="w-full border-border/60 bg-background shadow-lg shadow-black/5">
          <CardHeader className="">
            <span className="icon-tile size-10 [&>svg]:size-5">
              <KeyRound />
            </span>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {t('resetPassword.title')}
            </CardTitle>
            <CardDescription className="text-sm">
              {t('resetPassword.subtitle')}
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 sm:px-8">
            <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
              <PasswordFields
                passwordField={register('password')}
                confirmField={register('confirm')}
                password={watch('password') ?? ''}
                confirm={watch('confirm') ?? ''}
                showPasswordError={showPasswordError}
                showConfirmError={showConfirmError}
                confirmErrorKey={formState.errors.confirm?.message}
              />

              <Button
                type="submit"
                className="h-11 w-full font-medium"
                isLoading={reset.isPending}
              >
                {t('resetPassword.submit')}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="mt-6 flex-col gap-2 border-t px-6 py-4 sm:px-8">
            <p className="flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              {t('resetPassword.securityNote')}
            </p>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              {t('authShared.backToLogin')}
            </Link>
          </CardFooter>
        </Card>
      </AuthShell>
    )
  }

  // Top-level route: `_guest` isn't wrapping us, so pull in the auth canvas (and its
  // language switcher) directly to stay visually identical to accept-invite.
  return <AuthLayout>{body}</AuthLayout>
}

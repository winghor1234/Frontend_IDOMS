import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { KeyRound, LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'

import { AuthLayout } from '@/app/layouts/auth-layout'
import { useMustChangePassword } from '@/core/auth/auth-hooks'
import { authService } from '@/core/auth/auth-service'
import { useFirstPasswordChangeMutation } from '@/modules/platform/auth/api/mutations'
import { AuthShell } from '@/modules/platform/auth/components/auth-shell'
import { CurrentPasswordField } from '@/modules/platform/auth/components/current-password-field'
import {
  duePasswordErrors,
  PasswordFields,
} from '@/modules/platform/auth/components/password-fields'
import {
  applyNewPasswordRejection,
  newPasswordRejection,
  passwordChangeErrorMessage,
} from '@/modules/platform/auth/lib/login-error'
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

const SAME_AS_CURRENT = 'passwordGate.errors.sameAsCurrent'

const schema = z
  .object({
    current: z.string().min(1, 'passwordGate.errors.currentRequired'),
    ...passwordFormShape,
  })
  .refine(passwordsMatch.check, passwordsMatch.options)
  // Typing the given password back in would leave it known to whoever set it — the one
  // thing this screen exists to end. The server does not check it; this is where it can.
  .refine((d) => d.password !== d.current, {
    message: SAME_AS_CURRENT,
    path: ['password'],
  })

type FormValues = z.infer<typeof schema>

/**
 * Holds the app until a password an admin set is replaced by one only this person knows.
 *
 * An overlay rather than a route, so no URL can step around it and nothing underneath has
 * to know it exists: while `/me` says `must_change_password`, the whole signed-in app is
 * swapped for this card, and it comes back as soon as the change lands. A UI gate only, on
 * purpose — the flag protects the person from whoever knows their password, and blocking
 * it server-side would add a failure mode to every call and protect nothing more.
 */
export function PasswordChangeGate({ children }: { children: ReactNode }) {
  const mustChange = useMustChangePassword()
  return mustChange ? <PasswordChangeScreen /> : children
}

function PasswordChangeScreen() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const change = useFirstPasswordChangeMutation()

  const { register, handleSubmit, formState, watch, setError } =
    useForm<FormValues>({
      resolver: zodResolver(schema),
      // The rule checklist lights up as the person types, same as accept-invite.
      mode: 'onChange',
      defaultValues: { current: '', password: '', confirm: '' },
    })
  const { showPasswordError, showConfirmError } = duePasswordErrors(formState)
  const currentErrorKey =
    formState.touchedFields.current || formState.isSubmitted
      ? formState.errors.current?.message
      : undefined
  const sameAsCurrent = formState.errors.password?.message === SAME_AS_CURRENT
  // Set by `onError` below; the next edit of the field clears it.
  const serverRejection =
    formState.errors.password?.type === 'server'
      ? formState.errors.password.message
      : undefined

  const onSubmit = handleSubmit((values) =>
    change.mutate(
      { current_password: values.current, new_password: values.password },
      {
        onSuccess: () => toast.success(t('passwordGate.success')),
        // The server turning down the new password is about that field: its reason goes
        // under the fields (and rings the input), not in the generic line further down.
        onError: (error) => applyNewPasswordRejection(error, setError),
      }
    )
  )

  async function signOut() {
    try {
      await authService.logout()
    } finally {
      // Navigate BEFORE clearing — see topbar.tsx: `clear()` refetches every mounted
      // observer with tokens that are already gone, and those 401s hard-navigate.
      await navigate({ to: '/login', replace: true })
      queryClient.clear()
    }
  }

  return (
    <AuthLayout>
      <AuthShell>
        <Card className="w-full border-border/60 bg-background shadow-lg shadow-black/5">
          <CardHeader>
            <span className="icon-tile size-10 [&>svg]:size-5">
              <KeyRound />
            </span>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {t('passwordGate.title')}
            </CardTitle>
            <CardDescription className="text-sm">
              {t('passwordGate.subtitle')}
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 sm:px-8">
            <form className="space-y-5" onSubmit={onSubmit}>
              <CurrentPasswordField
                field={register('current')}
                errorKey={currentErrorKey}
              />

              <PasswordFields
                passwordField={register('password')}
                confirmField={register('confirm')}
                password={watch('password') ?? ''}
                confirm={watch('confirm') ?? ''}
                showPasswordError={showPasswordError}
                showConfirmError={showConfirmError}
                confirmErrorKey={formState.errors.confirm?.message}
                passwordLabel={t('passwordGate.newPassword')}
              />
              {sameAsCurrent ? (
                <p className="text-xs text-destructive">{t(SAME_AS_CURRENT)}</p>
              ) : null}
              {serverRejection ? (
                <p className="text-xs text-destructive">{serverRejection}</p>
              ) : null}

              {change.isError && !newPasswordRejection(change.error) ? (
                <p className="text-sm text-destructive">
                  {passwordChangeErrorMessage(change.error, t)}
                </p>
              ) : null}

              <Button
                type="submit"
                className="h-11 w-full font-medium"
                isLoading={change.isPending}
              >
                {t('passwordGate.submit')}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="mt-6 justify-center border-t px-6 py-4 sm:px-8">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => void signOut()}
            >
              <LogOut className="size-3.5" />
              {t('passwordGate.signOut')}
            </button>
          </CardFooter>
        </Card>
      </AuthShell>
    </AuthLayout>
  )
}

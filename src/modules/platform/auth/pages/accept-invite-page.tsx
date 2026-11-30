import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowLeft, Clock, LinkIcon, ShieldCheck, UserPlus } from 'lucide-react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import { AuthLayout } from '@/app/layouts/auth-layout'
import { ApiError } from '@/core/api/api-error'
import { rememberedIdentifier } from '@/core/auth/remembered-identifier'
import { AuthShell } from '@/modules/platform/auth/components/auth-shell'
import { AuthStatusCard } from '@/modules/platform/auth/components/auth-status-card'
import {
  duePasswordErrors,
  PasswordFields,
} from '@/modules/platform/auth/components/password-fields'
import {
  passwordFormShape,
  passwordsMatch,
} from '@/modules/platform/auth/lib/password-form-schema'
import { useAcceptInviteMutation } from '@/modules/platform/users/api/mutations'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import {
  InputBase,
  InputBaseControl,
  InputBaseInput,
} from '@/shared/components/ui/input-base'

const schema = z
  .object({ name: z.string().trim().max(120).optional(), ...passwordFormShape })
  .refine(passwordsMatch.check, passwordsMatch.options)

type FormValues = z.infer<typeof schema>

export function AcceptInvitePage() {
  const { t } = useTranslation()
  const search = useSearch({ from: '/accept-invite' }) as {
    token?: string
  }
  const navigate = useNavigate()
  const accept = useAcceptInviteMutation()
  const token = search.token ?? ''
  const [expired, setExpired] = useState(false)
  const nameId = useId()

  const { register, handleSubmit, formState, watch } = useForm<FormValues>({
    resolver: zodResolver(schema),
    // Requirements have to light up as the user types, not after a failed
    // submit — the checklist below is the whole point of the field.
    mode: 'onChange',
    defaultValues: { name: '', password: '', confirm: '' },
  })

  const { showPasswordError, showConfirmError } = duePasswordErrors(formState)

  async function onSubmit(values: FormValues) {
    if (!token) {
      toast.error(t('acceptInvite.missingTitle'))
      return
    }
    try {
      const { username } = await accept.mutateAsync({
        token,
        password: values.password,
        name: values.name?.trim() || undefined,
      })
      // The hand-off: /login opens with the username filled in — for an account with no
      // email, the only place besides their manager where the person learns it.
      if (username) rememberedIdentifier.apply(username, true)
      const hint = username && t('acceptInvite.yourUsername', { username })
      toast.success(t('acceptInvite.success'), { description: hint })
      void navigate({ to: '/login' })
    } catch (err) {
      // 400 covers invalid / expired / already-accepted — the server collapses them
      // deliberately, so one dedicated state ("ask for a fresh invite") is all the
      // information there is. 401 is the account-takeover guard: the address already
      // has a password, so this is not the holder.
      if (ApiError.isApiError(err) && err.status === 400) {
        setExpired(true)
        return
      }
      toast.error(
        err instanceof Error ? err.message : t('acceptInvite.failedGeneric')
      )
    }
  }

  if (expired) {
    return (
      <AuthLayout>
        <AuthStatusCard
          icon={<Clock />}
          title={t('acceptInvite.expiredTitle')}
          description={t('acceptInvite.expiredHint')}
        />
      </AuthLayout>
    )
  }

  if (!token) {
    return (
      <AuthLayout>
        <AuthStatusCard
          icon={<LinkIcon />}
          title={t('acceptInvite.missingTitle')}
          description={t('acceptInvite.missingHint')}
        />
      </AuthLayout>
    )
  }

  // Top-level route: `_guest` no longer wraps us, so pull in the auth canvas (and its
  // guest language switcher) directly — same as reset-password.
  return (
    <AuthLayout>
      <AuthShell>
        <Card className="w-full border-border/60 bg-background shadow-lg shadow-black/5">
          <CardHeader className="">
            <span className="icon-tile size-10 [&>svg]:size-5">
              <UserPlus />
            </span>
            <CardTitle className="text-2xl font-semibold tracking-tight">
              {t('acceptInvite.title')}
            </CardTitle>
            <CardDescription className="text-sm">
              {t('acceptInvite.subtitle')}
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 sm:px-8">
            <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <label className="text-sm font-medium" htmlFor={nameId}>
                    {t('acceptInvite.name')}
                  </label>
                  <span className="text-xs text-muted-foreground">
                    {t('acceptInvite.optional')}
                  </span>
                </div>
                <InputBase className="min-h-11 px-3 py-2">
                  <InputBaseControl>
                    <InputBaseInput
                      id={nameId}
                      autoComplete="name"
                      placeholder={t('acceptInvite.namePlaceholder')}
                      {...register('name')}
                    />
                  </InputBaseControl>
                </InputBase>
              </div>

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
                isLoading={accept.isPending}
              >
                {t('acceptInvite.submit')}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="mt-6 flex-col gap-2 border-t px-6 py-4 sm:px-8">
            <p className="flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              {t('acceptInvite.securityNote')}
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
    </AuthLayout>
  )
}

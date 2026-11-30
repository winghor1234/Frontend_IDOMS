import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, Info, MailCheck, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { useForgotPasswordMutation } from '@/modules/platform/auth/api/mutations'
import { AuthShell } from '@/modules/platform/auth/components/auth-shell'
import { AuthStatusCard } from '@/modules/platform/auth/components/auth-status-card'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

// A username or an email — nothing more to check: a malformed one gets the same reply.
const schema = z.object({
  identifier: z.string().trim().min(1, 'forgotPassword.errors.required'),
})

type FormValues = z.infer<typeof schema>

/**
 * Request a password-reset link, by username or email. The link always goes to the
 * account's EMAIL, so an account without one gets nothing — its manager resets it.
 *
 * The one rule this page exists to honour: **the outcome must not depend on the account.**
 * `POST /auth/forgot-password` answers identically for an unknown one, one with no email,
 * and one it mailed — it swallows send failures precisely so it can't be used as an
 * account-existence oracle — so this shows the same confirmation on success AND on error,
 * and never reports "no such user". A red toast here would undo the whole design, and so
 * would showing the no-email note only to accounts without one: it is static, on the form
 * and on the confirmation alike.
 */
export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const forgot = useForgotPasswordMutation()
  const [sentTo, setSentTo] = useState<string | null>(null)

  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '' },
  })

  async function onSubmit(values: FormValues) {
    const identifier = values.identifier.trim()
    try {
      await forgot.mutateAsync({ identifier })
    } catch {
      // Deliberately ignored — see the note above. A network failure and an unknown
      // account must look the same from here.
    }
    setSentTo(identifier)
  }

  const errorKey = formState.errors.identifier?.message
  const noEmailNote = (
    <p className="flex gap-2 rounded-md border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
      <Info className="mt-px size-3.5 shrink-0" />
      {t('forgotPassword.noEmailNote')}
    </p>
  )

  const body = sentTo ? (
    <AuthStatusCard
      icon={<MailCheck />}
      title={t('forgotPassword.sentTitle')}
      description={t('forgotPassword.sentHint', { identifier: sentTo })}
    >
      {noEmailNote}
    </AuthStatusCard>
  ) : (
    <AuthShell>
      <Card className="w-full border-border/60 bg-background shadow-lg shadow-black/5">
        <CardHeader>
          <span className="icon-tile size-10 [&>svg]:size-5">
            <MailCheck />
          </span>
          <CardTitle className="text-2xl font-semibold tracking-tight">
            {t('forgotPassword.title')}
          </CardTitle>
          <CardDescription className="text-sm">
            {t('forgotPassword.subtitle')}
          </CardDescription>
        </CardHeader>

        <CardContent className="px-6 sm:px-8">
          <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="forgot-identifier">
                {t('forgotPassword.identifier')}
              </Label>
              <Input
                id="forgot-identifier"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                placeholder={t('forgotPassword.identifierPlaceholder')}
                aria-invalid={errorKey ? true : undefined}
                {...register('identifier')}
              />
              {errorKey ? (
                <p className="text-xs text-destructive">{t(errorKey)}</p>
              ) : null}
            </div>

            {noEmailNote}

            <Button
              type="submit"
              className="h-11 w-full font-medium"
              isLoading={forgot.isPending}
            >
              {t('forgotPassword.submit')}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="mt-6 flex-col gap-2 border-t px-6 py-4 sm:px-8">
          <p className="flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5" />
            {t('forgotPassword.securityNote')}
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

  // NO <AuthLayout> here: this route sits under `_guest`, whose layout already supplies
  // the auth canvas and its guest language switcher. Wrapping again renders two.
  // (`/reset-password` and `/accept-invite` DO wrap themselves — they are top-level
  // routes precisely so an emailed link works while signed in.)
  return body
}

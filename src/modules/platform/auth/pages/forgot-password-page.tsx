import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { CheckCircle2, Info } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { Banner } from '@/modules/common/components/banner'
import { useForgotPasswordMutation } from '@/modules/platform/auth/api/mutations'
import {
  AuthFrame,
  AuthHeading,
} from '@/modules/platform/auth/components/auth-frame'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

// An email, a phone number or a username — nothing more to check: a malformed one gets the
// same reply.
const schema = z.object({
  identifier: z.string().trim().min(1, 'forgotPassword.errors.required'),
})

type FormValues = z.infer<typeof schema>

/**
 * Design `Auth` ▸ ຕັ້ງລະຫັດຜ່ານໃໝ່: request a reset link (valid 30 minutes). The link always
 * goes to the account's EMAIL (no SMS gateway yet), so an account without one gets nothing —
 * its administrator resets it.
 *
 * The one rule this page exists to honour: **the outcome must not depend on the account.**
 * `POST /auth/forgot-password` answers identically for an unknown one, one with no email,
 * and one it mailed, so this shows the same banner on success AND on error, never reports
 * "no such user", and the no-email note is static.
 */
export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const forgot = useForgotPasswordMutation()
  const [sent, setSent] = useState(false)

  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '' },
  })

  async function onSubmit(values: FormValues) {
    const identifier = values.identifier.trim()
    try {
      await forgot.mutateAsync({ identifier })
    } catch {
      // Deliberately ignored — a network failure and an unknown account must look the same.
    }
    setSent(true)
  }

  const errorKey = formState.errors.identifier?.message

  // NO <AuthLayout> here: this route sits under `_guest`, whose layout already supplies it.
  return (
    <AuthFrame>
      <AuthHeading
        title={t('forgotPassword.title')}
        desc={t('forgotPassword.subtitle')}
      />
      {sent && (
        <Banner tone="ok" icon={CheckCircle2}>
          {t('forgotPassword.sentHint')}
        </Banner>
      )}
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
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
            className="h-11"
            placeholder={t('forgotPassword.identifierPlaceholder')}
            aria-invalid={errorKey ? true : undefined}
            {...register('identifier')}
          />
          {errorKey ? (
            <p className="text-destructive text-xs">{t(errorKey)}</p>
          ) : null}
        </div>
        <p className="flex gap-2 rounded-md border bg-muted/40 px-3 py-2.5 text-muted-foreground text-xs">
          <Info className="mt-px size-3.5 shrink-0" />
          {t('forgotPassword.noEmailNote')}
        </p>
        <Button
          type="submit"
          className="h-11 w-full font-medium"
          isLoading={forgot.isPending}
        >
          {t('forgotPassword.submit')}
        </Button>
        <Button asChild variant="ghost" className="h-11 w-full">
          <Link to="/login">{t('authShared.backToLogin')}</Link>
        </Button>
      </form>
    </AuthFrame>
  )
}

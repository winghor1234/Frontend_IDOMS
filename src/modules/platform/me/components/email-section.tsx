import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Mail } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'

import { apiClient } from '@/core/api/api-client'
import { ApiError } from '@/core/api/api-error'
import { endpoints } from '@/core/api/endpoints'
import { authStore } from '@/core/auth/auth-store'
import { postSensitive } from '@/modules/platform/me/api/me-request'
import type { EmailChangePending } from '@/modules/platform/me/api/types'
import { RemoveEmailDialog } from '@/modules/platform/me/components/remove-email-dialog'
import { SectionCard } from '@/shared/components/layout/section-card'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

const schema = z.object({
  new_email: z.string().email('modules.me.email.invalid'),
  current_password: z.string().min(1, 'modules.me.common.required'),
})

type FormValues = z.infer<typeof schema>

/** The i18n key for a known failure, else the server's / thrown text as is. */
function emailError(e: unknown): { key: string } | { text: string } {
  if (ApiError.isApiError(e)) {
    if (e.status === 401) return { key: 'common.wrongPassword' }
    if (e.status === 409) return { key: 'email.inUse' }
    if (e.status === 400) return { key: 'email.same' }
    return { text: e.errorDetail }
  }
  return e instanceof Error ? { text: e.message } : { key: 'email.startFail' }
}

/**
 * The account's email. Changing it and ADDING a first one are the same staged flow — the
 * address goes live only once its inbox confirms. Removing it is offered only while a
 * username is left to sign in with.
 */
export function EmailSection() {
  const { t } = useTranslation()
  const { t: k } = useTranslation(undefined, { keyPrefix: 'modules.me' })
  const email = authStore((s) => s.user?.email)
  const username = authStore((s) => s.user?.username)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [requested, setRequested] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const { register, handleSubmit, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { new_email: '', current_password: '' },
  })

  async function onSubmit(values: FormValues) {
    setPending(true)
    try {
      await postSensitive<EmailChangePending>(endpoints.me.emailChange, values)
      setRequested(values.new_email)
      reset()
      toast.success(k('email.checkInbox'))
    } catch (e) {
      const err = emailError(e)
      toast.error('key' in err ? k(err.key) : err.text)
    } finally {
      setPending(false)
    }
  }

  async function cancelRequest() {
    setCanceling(true)
    try {
      await apiClient.delete<void>(endpoints.me.emailChange)
      setRequested(null)
      toast.success(k('email.canceled'))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : k('email.cancelFail'))
    } finally {
      setCanceling(false)
    }
  }

  return (
    <SectionCard
      icon={<Mail />}
      title={k('email.title')}
      description={
        email ? (
          <>
            {k('email.current')}{' '}
            <span className="font-medium text-foreground">{email}</span>
          </>
        ) : (
          k('email.none')
        )
      }
    >
      <div>
        {requested ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2 rounded-md border border-success/40 bg-success/10 p-3 text-sm">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <div>
                <p className="font-medium">{k('email.checkInbox')}</p>
                <p className="text-muted-foreground">
                  {k('email.sentTo', { email: requested })}{' '}
                  {email ? k('email.staysSame') : k('email.addedOnConfirm')}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={cancelRequest}
              disabled={canceling}
            >
              {canceling ? k('email.canceling') : k('email.cancelRequest')}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-email">
                {email ? k('email.newEmail') : k('email.email')}
              </Label>
              <Input
                id="new-email"
                type="email"
                autoComplete="email"
                {...register('new_email')}
              />
              {formState.errors.new_email && (
                <p className="text-xs text-destructive">
                  {t(formState.errors.new_email.message ?? '')}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email-current-pw">
                {k('common.currentPassword')}
              </Label>
              <Input
                id="email-current-pw"
                type="password"
                autoComplete="current-password"
                {...register('current_password')}
              />
              {formState.errors.current_password && (
                <p className="text-xs text-destructive">
                  {t(formState.errors.current_password.message ?? '')}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {k('email.passwordHint')}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {email && username ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="mr-auto text-destructive hover:text-destructive"
                  onClick={() => setRemoveOpen(true)}
                >
                  {k('email.remove')}
                </Button>
              ) : null}
              <Button type="submit" disabled={pending}>
                {pending
                  ? k('email.sending')
                  : email
                    ? k('email.change')
                    : k('email.add')}
              </Button>
            </div>
          </form>
        )}
      </div>
      {email && username ? (
        <RemoveEmailDialog
          open={removeOpen}
          onOpenChange={setRemoveOpen}
          email={email}
          username={username}
        />
      ) : null}
    </SectionCard>
  )
}

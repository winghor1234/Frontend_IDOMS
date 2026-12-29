import { Fingerprint } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { BiometricError, useBiometricSupport } from '@/core/webauthn'
import {
  useRegisterPasskeyMutation,
  useRemovePasskeyMutation,
} from '@/modules/platform/me/api/mutations'
import { usePasskeysQuery } from '@/modules/platform/me/api/queries'
import { PasskeyRow } from '@/modules/platform/me/components/biometric/passkey-row'
import { ConfirmDialog } from '@/shared/components/feedback/confirm-dialog'
import { SectionCard } from '@/shared/components/layout/section-card'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'

/** What went wrong, in words the person at the keyboard can act on. */
function enrolMessage(error: unknown, k: (key: string) => string): string {
  if (error instanceof BiometricError) {
    switch (error.kind) {
      case 'cancelled':
        return k('cancelled')
      case 'already-registered':
        return k('already')
      case 'unsupported':
        return k('unsupported')
      default:
        return k('fail')
    }
  }
  return error instanceof Error ? error.message : k('failShort')
}

function LoadingRows() {
  return (
    <ul className="divide-y border-t">
      {[0, 1].map((i) => (
        <li className="flex items-center gap-3 px-4 py-3 sm:px-6" key={i}>
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * "Biometric sign-in" — enrol this device, and manage the ones already registered.
 *
 * The SECTION renders whenever the account could have passkeys; only the enrol BUTTON is
 * gated on this device having an authenticator. Hiding the whole card on a machine without
 * a sensor would strand a passkey enrolled on a phone with no way to revoke it, which is
 * the one thing a security screen must never do.
 */
export function BiometricSection() {
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.me.passkey',
  })
  const { t: c } = useTranslation(undefined, { keyPrefix: 'modules.me.common' })
  const supported = useBiometricSupport()
  const { data, isLoading } = usePasskeysQuery()
  const register = useRegisterPasskeyMutation()
  const remove = useRemovePasskeyMutation()
  const [pendingRemoval, setPendingRemoval] = useState<{
    id: string
    name: string
  } | null>(null)

  const devices = data?.items ?? []

  function enrol() {
    register.mutate(undefined, {
      onSuccess: (device) =>
        toast.success(k('added', { name: device.device_name })),
    })
  }

  async function confirmRemoval() {
    if (!pendingRemoval) return
    try {
      await remove.mutateAsync(pendingRemoval.id)
      toast.success(k('removed', { name: pendingRemoval.name }))
      setPendingRemoval(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : k('removeFail'))
    }
  }

  return (
    <SectionCard
      icon={<Fingerprint />}
      title={k('title')}
      description={k('desc')}
      action={
        devices.length > 0 ? (
          <Badge variant="success" size="sm">
            {c('on')}
          </Badge>
        ) : (
          <Badge variant="outline" size="sm">
            {c('off')}
          </Badge>
        )
      }
      contentClassName={devices.length > 0 ? 'p-0 sm:p-0' : undefined}
    >
      {isLoading ? (
        <LoadingRows />
      ) : (
        <>
          {devices.length > 0 ? (
            <ul className="divide-y border-t">
              {devices.map((device) => (
                <PasskeyRow
                  device={device}
                  key={device.id}
                  onRemove={() =>
                    setPendingRemoval({
                      id: device.id,
                      name: device.device_name,
                    })
                  }
                  removing={remove.isPending}
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{k('none')}</p>
          )}

          <div
            className={
              devices.length > 0
                ? 'flex flex-col items-end gap-2 border-t px-4 py-4 sm:px-6'
                : 'mt-4 flex flex-col items-start gap-2'
            }
          >
            {supported === true ? (
              <Button
                isLoading={register.isPending}
                onClick={enrol}
                variant="outline"
              >
                {devices.length > 0 ? k('addThis') : k('setUp')}
              </Button>
            ) : supported === false ? (
              // Say why there is no button. A missing control with no explanation reads as
              // a bug, and this one is a property of the machine, not of the account.
              <p className="text-sm text-muted-foreground">{k('noSensor')}</p>
            ) : null}

            {register.isError ? (
              <p
                className={
                  register.error instanceof BiometricError &&
                  register.error.kind === 'cancelled'
                    ? 'text-sm text-muted-foreground'
                    : 'text-sm text-destructive'
                }
              >
                {enrolMessage(register.error, k)}
              </p>
            ) : null}
          </div>
        </>
      )}

      <ConfirmDialog
        confirmLabel={k('removeLabel')}
        description={
          pendingRemoval
            ? k('removeDesc', { name: pendingRemoval.name })
            : undefined
        }
        isLoading={remove.isPending}
        onConfirm={confirmRemoval}
        onOpenChange={(open) => {
          if (!open) setPendingRemoval(null)
        }}
        open={pendingRemoval !== null}
        title={k('removeTitle')}
      />
    </SectionCard>
  )
}

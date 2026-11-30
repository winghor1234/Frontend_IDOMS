import { Fingerprint } from 'lucide-react'
import { useState } from 'react'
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
function enrolMessage(error: unknown): string {
  if (error instanceof BiometricError) {
    switch (error.kind) {
      case 'cancelled':
        return 'Setup was cancelled.'
      case 'already-registered':
        return 'This device is already set up for biometric sign-in.'
      case 'unsupported':
        return 'This device cannot use biometric sign-in.'
      default:
        return "Couldn't set up biometric sign-in. Please try again."
    }
  }
  return error instanceof Error
    ? error.message
    : "Couldn't set up biometric sign-in."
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
        toast.success(`${device.device_name} can now sign you in`),
    })
  }

  async function confirmRemoval() {
    if (!pendingRemoval) return
    try {
      await remove.mutateAsync(pendingRemoval.id)
      toast.success(`${pendingRemoval.name} removed`)
      setPendingRemoval(null)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't remove that device"
      )
    }
  }

  return (
    <SectionCard
      icon={<Fingerprint />}
      title="Biometric sign-in"
      description="Use Face ID, Touch ID or Windows Hello instead of typing your password. Your password keeps working either way."
      action={
        devices.length > 0 ? (
          <Badge variant="success" size="sm">
            On
          </Badge>
        ) : (
          <Badge variant="outline" size="sm">
            Off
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
            <p className="text-sm text-muted-foreground">
              No devices set up yet. Add this one to sign in with a look or a
              fingerprint.
            </p>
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
                {devices.length > 0
                  ? 'Add this device'
                  : 'Set up biometric sign-in'}
              </Button>
            ) : supported === false ? (
              // Say why there is no button. A missing control with no explanation reads as
              // a bug, and this one is a property of the machine, not of the account.
              <p className="text-sm text-muted-foreground">
                This device doesn’t have a fingerprint or face sensor available
                to the browser.
              </p>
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
                {enrolMessage(register.error)}
              </p>
            ) : null}
          </div>
        </>
      )}

      <ConfirmDialog
        confirmLabel="Remove device"
        description={
          pendingRemoval
            ? `${pendingRemoval.name} will no longer be able to sign in with biometrics. You can set it up again at any time.`
            : undefined
        }
        isLoading={remove.isPending}
        onConfirm={confirmRemoval}
        onOpenChange={(open) => {
          if (!open) setPendingRemoval(null)
        }}
        open={pendingRemoval !== null}
        title="Remove this device?"
      />
    </SectionCard>
  )
}

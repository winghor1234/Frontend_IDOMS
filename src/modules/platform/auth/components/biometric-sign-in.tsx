import { Fingerprint } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLoginWebauthn } from '@/core/auth/auth-hooks'
import { useBiometricSupport } from '@/core/webauthn'
import {
  biometricErrorMessage,
  isBiometricCancellation,
} from '@/modules/platform/auth/lib/login-error'
import { Button } from '@/shared/components/ui/button'

interface BiometricSignInProps {
  /** Username or email — a hint that lets the server offer a non-discoverable passkey
   *  for this account. Leave it undefined when the field is empty. */
  identifier?: string
  remember: boolean
  onSuccess: () => void
}

/**
 * "Sign in with Face ID / Touch ID", beside the password form.
 *
 * Renders NOTHING at all unless this device actually has a platform authenticator — a
 * button that opens a prompt the machine cannot answer is worse than no button. The check
 * is tri-state, and `=== true` is deliberate: `null` means "still probing", and treating
 * it as supported would flash the button on and off on machines without a sensor.
 */
export function BiometricSignIn({
  identifier,
  remember,
  onSuccess,
}: BiometricSignInProps) {
  const { t } = useTranslation()
  const supported = useBiometricSupport()
  const login = useLoginWebauthn()

  if (supported !== true) return null

  const cancelled = login.isError && isBiometricCancellation(login.error)

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">
          {t('login.biometric.or')}
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-11 w-full font-medium"
        isLoading={login.isPending}
        leadingIcon={<Fingerprint className="size-4" />}
        onClick={() => login.mutate({ identifier, remember }, { onSuccess })}
      >
        {login.isPending
          ? t('login.biometric.signingIn')
          : t('login.biometric.button')}
      </Button>

      {login.isError ? (
        // Dismissing the OS prompt is a normal choice, so it reads as a note rather than a
        // failure. Everything else is a real error and keeps the destructive colour.
        <p
          className={
            cancelled
              ? 'text-sm text-muted-foreground'
              : 'text-sm text-destructive'
          }
        >
          {biometricErrorMessage(login.error, t)}
        </p>
      ) : null}
    </div>
  )
}

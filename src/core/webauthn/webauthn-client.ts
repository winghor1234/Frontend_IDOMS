import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser'
import {
  startAuthentication,
  startRegistration,
  WebAuthnError,
} from '@simplewebauthn/browser'
import { apiClient } from '@/core/api/api-client'
import { endpoints } from '@/core/api/endpoints'

/**
 * The browser half of biometric sign-in.
 *
 * Only the CEREMONY lives here. Persisting tokens and seating a session stays in
 * `core/auth/auth-service`, so there is still exactly one place in the app that knows how
 * a session is stored — biometric sign-in is a new credential, not a new session mechanism.
 */

export type BiometricErrorKind =
  /** The person dismissed the OS prompt, or it timed out waiting for them. */
  | 'cancelled'
  /** This authenticator is already enrolled — the browser honoured `excludeCredentials`. */
  | 'already-registered'
  /** No usable platform authenticator, or the page isn't allowed to ask for one. */
  | 'unsupported'
  | 'failed'

/**
 * A ceremony that did not complete. Thrown rather than returned so it flows through
 * TanStack's `mutation.error` like every other failure; `kind` is what the UI branches on,
 * because "you cancelled" must not be rendered in the same red as "that didn't work".
 */
export class BiometricError extends Error {
  readonly kind: BiometricErrorKind

  constructor(
    kind: BiometricErrorKind,
    message: string,
    options?: { cause?: unknown }
  ) {
    super(message, options)
    this.name = 'BiometricError'
    this.kind = kind
  }
}

/** One registered device, as `GET /auth/webauthn/credentials` returns it. */
export interface BiometricDevice {
  id: string
  device_name: string
  transports: string[]
  backed_up: boolean
  created_at: string
  last_used_at: string | null
}

/**
 * Why a ceremony failed, from the underlying DOMException.
 *
 * SimpleWebAuthn deliberately does NOT interpret `NotAllowedError` — platforms overload it
 * for cancellation, timeout and several policy refusals — so it reports
 * `ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY` and leaves the original exception in `cause`.
 * That means the real reason is one level down, and reading `err.code` alone would classify
 * every cancellation as a hard failure.
 */
function classify(err: unknown): BiometricErrorKind {
  const cause = (err as { cause?: unknown } | null)?.cause
  const name =
    cause instanceof Error ? cause.name : err instanceof Error ? err.name : null

  switch (name) {
    case 'NotAllowedError':
      return 'cancelled'
    case 'InvalidStateError':
      return 'already-registered'
    case 'NotSupportedError':
    case 'SecurityError':
      return 'unsupported'
    default:
      break
  }

  if (err instanceof WebAuthnError) {
    if (err.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED')
      return 'already-registered'
    if (err.code === 'ERROR_CEREMONY_ABORTED') return 'cancelled'
  }
  return 'failed'
}

/** Wrap anything the credential API throws; server errors pass through as ApiError. */
function asBiometricError(err: unknown): BiometricError {
  const kind = classify(err)
  return new BiometricError(
    kind,
    err instanceof Error ? err.message : 'Biometric request failed',
    { cause: err }
  )
}

/**
 * Enrol a passkey for the signed-in user.
 *
 * `deviceName` is optional: the server defaults it from the request's own device
 * information, which is the same label "Active sessions" already shows.
 */
export async function registerBiometric(
  deviceName?: string
): Promise<BiometricDevice> {
  const options = await apiClient.post<PublicKeyCredentialCreationOptionsJSON>(
    endpoints.auth.webauthn.registerOptions
  )

  let attestation: Awaited<ReturnType<typeof startRegistration>>
  try {
    attestation = await startRegistration({ optionsJSON: options })
  } catch (err) {
    throw asBiometricError(err)
  }

  return apiClient.post<BiometricDevice>(
    endpoints.auth.webauthn.registerVerify,
    {
      response: attestation,
      device_name: deviceName,
    }
  )
}

/**
 * Run the sign-in ceremony and hand back the assertion. Stops short of exchanging it for
 * a session on purpose — see the note at the top of this file.
 *
 * `identifier` (a username or an email) is a hint that lets the server name this account's
 * credentials, which is what makes a NON-discoverable passkey offerable. Omit it for the
 * usernameless path, where the authenticator itself decides which credential to assert
 * with — the body is then `{}`, never `{ identifier: '' }`, which the server would reject.
 */
export async function startBiometricLogin(
  identifier?: string
): Promise<AuthenticationResponseJSON> {
  const options = await apiClient.post<PublicKeyCredentialRequestOptionsJSON>(
    endpoints.auth.webauthn.loginOptions,
    identifier ? { identifier } : {}
  )

  try {
    return await startAuthentication({ optionsJSON: options })
  } catch (err) {
    throw asBiometricError(err)
  }
}

export function listBiometricDevices(): Promise<{ items: BiometricDevice[] }> {
  return apiClient.get<{ items: BiometricDevice[] }>(
    endpoints.auth.webauthn.credentials
  )
}

export function removeBiometricDevice(id: string): Promise<void> {
  return apiClient.delete<void>(endpoints.auth.webauthn.credential(id))
}

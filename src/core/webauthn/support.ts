import { browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { useEffect, useState } from 'react'

/**
 * Whether this device can actually do biometric sign-in.
 *
 * Three gates, cheapest first, because the last one is an async call into the platform:
 *
 *   1. `window.PublicKeyCredential` — the API exists at all. Absent on old browsers and
 *      in any non-secure context (WebAuthn is https-only; `localhost` counts as secure).
 *   2. `browserSupportsWebAuthn()` — the library's own feature test.
 *   3. `isUserVerifyingPlatformAuthenticatorAvailable()` — the one that matters. A browser
 *      can support WebAuthn perfectly while the machine has no Touch ID, no Windows Hello
 *      and no enrolled fingerprint, and offering a button there is a dead end.
 *
 * Never throws: a browser that rejects the probe is treated as unsupported, because the
 * only thing the caller can do with the answer is show or hide a button.
 */
export async function isBiometricSupported(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false
  if (!browserSupportsWebAuthn()) return false
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch {
    return false
  }
}

/**
 * `isBiometricSupported()` as a hook, since every call site needs it on mount.
 *
 * `null` while the probe is in flight and is NOT the same as `false`: rendering the button
 * on `!== false` would flash it on machines that turn out to have no authenticator, so
 * call sites should gate on `=== true`.
 */
export function useBiometricSupport(): boolean | null {
  const [supported, setSupported] = useState<boolean | null>(null)

  useEffect(() => {
    let alive = true
    void isBiometricSupported().then((result) => {
      if (alive) setSupported(result)
    })
    return () => {
      alive = false
    }
  }, [])

  return supported
}

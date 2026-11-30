import { apiClient } from '@/core/api/api-client'
import { ApiError } from '@/core/api/api-error'
import { endpoints } from '@/core/api/endpoints'
import type { MeResponse } from '@/core/types/auth'
import { startBiometricLogin } from '@/core/webauthn'
import { authStore } from './auth-store'
import { clearRefreshDebounce } from './session-manager'
import { tokenStorage } from './token'

export interface LoginCredentials {
  /** A username or an email — the server tells them apart (a username never has `@`). */
  identifier: string
  password: string
  /**
   * "Keep me signed in". Optional on purpose: omitting it is a real, distinct state that
   * tells the server to keep this client on its existing session lifetime. The login form
   * always sends a boolean; nothing else does.
   */
  remember_me?: boolean
}

interface TokenResponse {
  access_token: string
  refresh_token: string
}

/** A 2FA-enabled account gets this instead of tokens; the caller must complete
 *  the challenge via {@link authService.loginMfa}. */
interface MfaRequiredResponse {
  mfa_required: true
  mfa_token: string
}

/** Discriminated result of the password step. */
export type LoginResult =
  | { mfaRequired: false }
  | { mfaRequired: true; mfaToken: string }

/**
 * `remember` decides which store the session is seated in — localStorage when the box is
 * ticked, sessionStorage when it is not. It defaults to `true`, which is both the checkbox's
 * default and the behaviour every caller had before this parameter existed.
 */
function persistTokens(res: TokenResponse, remember = true): void {
  tokenStorage.setTokens(
    { access: res.access_token, refresh: res.refresh_token },
    { remember }
  )
  // The debounce is keyed by time, not by session. A verdict left over from the session we
  // just replaced would govern the first 401 of this one — either short-circuiting the
  // refresh to a token that no longer exists, or declaring the brand-new session dead.
  clearRefreshDebounce()
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    const res = await apiClient.post<TokenResponse | MfaRequiredResponse>(
      endpoints.auth.login,
      credentials
    )
    // Defensive: the fetcher returns `undefined` for bodies it swallows. It must never do
    // that for /auth/login (see isAuthHandshakeUrl), but a bare `in` on undefined throws a
    // TypeError the form can't explain — fail with a real ApiError instead.
    if (!res) throw new ApiError('Empty response from sign-in', 0)
    if ('mfa_required' in res)
      return { mfaRequired: true, mfaToken: res.mfa_token }
    persistTokens(res, credentials.remember_me !== false)
    return { mfaRequired: false }
  },

  /**
   * Second step of a 2FA sign-in: trade the challenge token + code for a session.
   *
   * `remember` has to be repeated here because the tokens are issued at THIS step, not the
   * password one — the server replays the choice from the challenge token for the session's
   * lifetime, and this is the client-side half of the same thing.
   */
  async loginMfa(
    mfaToken: string,
    code: string,
    remember = true
  ): Promise<void> {
    const res = await apiClient.post<TokenResponse>(endpoints.auth.loginMfa, {
      mfa_token: mfaToken,
      code,
    })
    persistTokens(res, remember)
  },

  /**
   * Biometric sign-in — Face ID / Touch ID / Windows Hello.
   *
   * The passkey replaces the PASSWORD step and nothing else: the assertion is exchanged
   * for the same token pair `/auth/login` returns, and seated through the same
   * `persistTokens`, so everything downstream of a session is unaware of how it was opened.
   *
   * There is no MFA branch here, and that is deliberate rather than missing: a platform
   * authenticator asserting under `userVerification: "required"` has already proven both
   * factors — the device is possessed and the person unlocked it — so the server issues
   * tokens directly. See `AuthService.webauthnLogin` on the backend.
   */
  async loginWithBiometric(
    identifier?: string,
    remember = true
  ): Promise<void> {
    const assertion = await startBiometricLogin(identifier)
    const res = await apiClient.post<TokenResponse>(
      endpoints.auth.webauthn.loginVerify,
      { response: assertion, remember_me: remember }
    )
    if (!res) throw new ApiError('Empty response from sign-in', 0)
    persistTokens(res, remember)
  },

  async logout() {
    const refreshToken = tokenStorage.getRefreshToken()
    try {
      if (refreshToken) {
        await apiClient.post(endpoints.auth.logout, {
          refresh_token: refreshToken,
        })
      }
    } finally {
      authStore.getState().logout()
    }
  },

  /**
   * Requests a reset link for a username or an email. The link always goes to the
   * account's EMAIL — an account without one gets nothing (its admin resets it instead).
   *
   * ALWAYS resolves for a well-formed request, whatever the identifier: the endpoint
   * answers the same for an unknown account, and for one with no email, on purpose, so
   * that a caller cannot use it to discover which accounts exist. The page must therefore
   * show the same confirmation either way — do not branch on the response.
   */
  async forgotPassword(identifier: string) {
    return apiClient.post(endpoints.auth.forgotPassword, { identifier })
  },

  /** Redeems a single-use reset grant; see `modules/platform/auth` for the page. */
  async resetPassword(token: string, newPassword: string) {
    return apiClient.post(endpoints.auth.resetPassword, {
      token,
      new_password: newPassword,
    })
  },

  async fetchMe() {
    return apiClient.get<MeResponse>(endpoints.me.get)
  },
}

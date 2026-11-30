import type { ApiErrorIssue, ApiErrorMeta } from '@/core/api/api-error'
import { ApiError } from '@/core/api/api-error'
import { endSession } from '@/core/auth/end-session'
import { sessionManager } from '@/core/auth/session-manager'
import { tokenStorage } from '@/core/auth/token'
import { clientHeaders } from '@/core/utils/client-info'
import { contentLocaleHeaders } from '@/core/utils/content-locale'

type ApiErrorShape = {
  message?: string
  /** FastAPI HTTPException default body */
  detail?:
    | string
    | string[]
    | Array<{ loc?: unknown; msg?: string; type?: string }>
  error?:
    | string
    | {
        code?: string
        message?: string
        status_code?: number
      }
  /**
   * Our own backend's actual wire shape is flat — `{ detail, code, meta }` (see
   * `errorHandler.ts`) — NOT the nested `{ error: { code } }` shape above, which
   * only ever matched the FastAPI reference this was ported from. `code` here was
   * silently always `undefined` for every real response until this field existed.
   */
  code?: string
  meta?: ApiErrorMeta
} | null

async function parseJsonSafe(res: Response): Promise<ApiErrorShape> {
  try {
    return await res.clone().json()
  } catch {
    return null
  }
}

/**
 * Validation `detail` arrives as a list of `{ loc, msg, type }` issues (FastAPI-style,
 * ported verbatim by our `ValidationError`). `loc` is only usable once every element is a
 * string/number turned into a string — a raw `loc` that isn't an array, or an element
 * missing `msg`, is dropped rather than surfaced as a malformed field path.
 */
function toApiErrorIssues(
  d: Array<string | { loc?: unknown; msg?: string; type?: string }>
): ApiErrorIssue[] {
  const issues: ApiErrorIssue[] = []
  for (const d0 of d) {
    if (!d0 || typeof d0 !== 'object' || !d0.msg) continue
    const loc = Array.isArray(d0.loc) ? d0.loc.map(String) : []
    // `type` is tolerated as missing (defaults to '') rather than dropping the whole
    // issue — the field name + message are still actionable without it.
    issues.push({ loc, msg: d0.msg, type: d0.type ?? '' })
  }
  return issues
}

async function getErrorMessageAndCode(res: Response): Promise<{
  message: string
  code: string | undefined
  meta: ApiErrorMeta | undefined
  issues: ApiErrorIssue[] | undefined
}> {
  const contentType = res.headers.get('content-type')
  if (contentType?.includes('application/json')) {
    const data = await parseJsonSafe(res)
    if (data) {
      let code: string | undefined
      let message: string | undefined
      let issues: ApiErrorIssue[] | undefined
      if (data.error && typeof data.error === 'object' && data.error.message) {
        message = data.error.message
        code = data.error.code
      } else if (typeof data.error === 'string') {
        code = data.error
      }
      // Our backend's real shape — flat `code`, checked after the FastAPI-shaped
      // branches above so a genuinely nested `error.code` (if ever proxied from
      // elsewhere) still wins.
      if (!code && typeof data.code === 'string') {
        code = data.code
      }
      if (!message) {
        const d = data.detail
        if (typeof d === 'string' && d.trim()) {
          message = d
        } else if (Array.isArray(d) && d.length > 0) {
          issues = toApiErrorIssues(d)
          const first = d[0]
          if (typeof first === 'string') message = first
          else if (
            first &&
            typeof first === 'object' &&
            'msg' in first &&
            first.msg
          ) {
            message = String(first.msg)
          }
        }
      }
      if (!message && data.message) {
        message = String(data.message)
      }
      if (message || code) {
        return {
          message: message ?? getDefaultErrorMessage(res.status),
          code,
          meta: data.meta,
          issues,
        }
      }
    }
  }

  return {
    message: await getErrorMessageFallback(res),
    code: undefined,
    meta: undefined,
    issues: undefined,
  }
}

async function getErrorMessageFallback(res: Response): Promise<string> {
  try {
    const text = await res.clone().text()

    if (text.trim().startsWith('<') || text.includes('<!DOCTYPE')) {
      return getDefaultErrorMessage(res.status)
    }

    if (text.length < 200 && !text.includes('<')) {
      return text
    }
  } catch {
    // If we can't read the response, fall back to default
  }

  return getDefaultErrorMessage(res.status)
}

function getDefaultErrorMessage(status: number): string {
  switch (status) {
    case 401:
      return 'Unauthorized'
    case 403:
      return 'Forbidden'
    case 404:
      return 'Not Found'
    case 422:
      return 'Invalid Data'
    case 429:
      return 'Too Many Requests'
    case 500:
      return 'Server Error'
    case 502:
      return 'Bad Gateway'
    case 503:
      return 'Service Unavailable'
    case 504:
      return 'Gateway Timeout'
    default:
      if (status >= 500) {
        return 'Server Error'
      }
      if (status >= 400) {
        return 'Bad Request'
      }
      return 'An Error Occurred'
  }
}

function getAuthHeaders(): Record<string, string> {
  const token = tokenStorage.getAccessToken()
  if (token) {
    return { Authorization: `Bearer ${token}` }
  }
  return {}
}

/**
 * Credential endpoints must never trigger the refresh-and-redirect branch below: a 401
 * from ``/auth/login`` means "wrong email or password", not "your session expired", and
 * bouncing to /login would discard the error before the form could show it.
 */
export function isAuthHandshakeUrl(url: string): boolean {
  const lower = url.toLowerCase()
  return (
    // also covers /auth/login/mfa
    lower.includes('/auth/login') ||
    // does NOT contain "/auth/login" — must be listed separately
    lower.includes('/auth/platform-login') ||
    lower.includes('/auth/refresh') ||
    lower.includes('/auth/forgot-password') ||
    lower.includes('/auth/reset-password') ||
    // Biometric sign-in. Does NOT contain "/auth/login" (the segment is
    // /auth/webauthn/login/...), so without this line a failed passkey assertion would be
    // read as a dead session: refresh, endSession, hard navigate to /login — and the error
    // the form was supposed to show is gone.
    lower.includes('/auth/webauthn/login')
  )
}

/** 204/205 and empty bodies are valid (e.g. DELETE); ``res.json()`` would throw. */
async function parseOkResponseBody<T>(res: Response): Promise<T> {
  if (res.status === 204 || res.status === 205) {
    return undefined as unknown as T
  }
  const raw = await res.text()
  const trimmed = raw.trim()
  if (!trimmed) {
    return undefined as unknown as T
  }
  return JSON.parse(trimmed) as T
}

async function requestJson<TResponse>(
  url: string,
  init: RequestInit
): Promise<TResponse> {
  const authHeaders = getAuthHeaders()
  const headers = {
    ...authHeaders,
    // Identifies THIS app (and, on auth calls, the device) so the sessions list can
    // say which app a session belongs to. Never security-relevant — see client-info.
    ...clientHeaders(url),
    ...contentLocaleHeaders(),
    ...(init.headers as Record<string, string> | undefined),
  }

  const res = await fetch(url, { ...init, headers, credentials: 'include' })
  if (!res.ok) {
    if (res.status === 401 && !isAuthHandshakeUrl(url)) {
      const outcome = await sessionManager.refreshAccessToken(
        authHeaders.Authorization?.slice('Bearer '.length) ?? null
      )

      if (outcome.kind === 'transient') {
        // Status 0 is load-bearing: `query-provider.tsx`'s retry predicate only skips
        // retries for `4xx` (`status >= 400 && status < 500`), so a `0` status gets retried
        // automatically (up to 2x) by TanStack Query — the user sees a brief delay while a
        // `tsx watch` restart or a wifi blip clears up, never a bounce to /login.
        throw new ApiError(
          'Network unavailable',
          0,
          'Network unavailable',
          'network_unavailable'
        )
      }

      if (outcome.kind === 'ok') {
        const retryHeaders = {
          ...clientHeaders(url),
          ...contentLocaleHeaders(),
          ...(init.headers as Record<string, string> | undefined),
          Authorization: `Bearer ${outcome.token}`,
        }
        const retryRes = await fetch(url, {
          ...init,
          headers: retryHeaders,
          credentials: 'include',
        })
        if (retryRes.ok) {
          return parseOkResponseBody<TResponse>(retryRes)
        }
        // The refresh WORKED, so the session is alive — the server just validated the
        // refresh token and minted this request's token. Whatever the retry's status is now
        // (403 no permission, 404, 409, 429 rate limit, 500, or even ANOTHER 401 for some
        // unrelated reason) it is the server rejecting this particular request, not the
        // session. Signing the user out here was the bug: it bounced them to /login holding
        // a perfectly valid token, `_guest` bounced them straight back in, and the cycle
        // repeated as full page loads. Always surface it as an ordinary API error instead.
        const {
          message: retryMessage,
          code: retryCode,
          meta: retryMeta,
          issues: retryIssues,
        } = await getErrorMessageAndCode(retryRes)
        throw new ApiError(
          retryMessage || `HTTP ${retryRes.status}: ${retryRes.statusText}`,
          retryRes.status,
          retryMessage,
          retryCode,
          undefined,
          retryMeta,
          retryIssues
        )
      }

      // `outcome.kind === 'dead'`: the refresh token was rejected, revoked, or never existed
      // — the session is genuinely gone. `endSession` clears the tokens, dedupes concurrent
      // callers, and carries WHY: `assign` is a full page load, so a toast fired here would
      // be torn down before it could be read; the login card renders the reason instead.
      // The distinction matters — being signed out from another device is deliberate, and
      // telling that person "your session expired" is quietly misleading.
      endSession(sessionManager.signOutReason())
      // Must throw, not `return undefined`: TanStack Query records a resolved undefined as
      // a SUCCESSFUL query, so nothing downstream can tell a dead session from real data.
      throw new ApiError('Session ended', 401, 'Session ended', 'session_ended')
    }

    const {
      message: errorMessage,
      code: errorCode,
      meta: errorMeta,
      issues: errorIssues,
    } = await getErrorMessageAndCode(res)
    throw new ApiError(
      errorMessage || `HTTP ${res.status}: ${res.statusText}`,
      res.status,
      errorMessage,
      errorCode,
      undefined,
      errorMeta,
      errorIssues
    )
  }

  return parseOkResponseBody<TResponse>(res)
}

/**
 * What a caller may set on a request beyond its body.
 *
 * `signal` is the reason this type exists: `requestJson` has always spread `init` into
 * `fetch`, so an AbortSignal would have worked all along — but no public wrapper accepted one,
 * so nothing in the app could cancel a request in flight. Export Data pages nine entities at
 * once and has to stop paying for an entity the moment it is deselected.
 */
export interface RequestOptions {
  headers?: Record<string, string>
  signal?: AbortSignal
}

export const fetcher = {
  get: async <TResponse>(url: string, options?: RequestOptions) => {
    return requestJson<TResponse>(url, {
      credentials: 'include',
      signal: options?.signal,
      headers: options?.headers,
    })
  },
  postForm: async <TResponse>(
    url: string,
    body: FormData,
    options?: RequestOptions
  ) => {
    return requestJson<TResponse>(url, {
      method: 'POST',
      body,
      credentials: 'include',
      signal: options?.signal,
      headers: options?.headers,
    })
  },
  post: async <TResponse>(
    url: string,
    body?: unknown,
    options?: RequestOptions
  ) => {
    return requestJson<TResponse>(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
      body: JSON.stringify(body ?? {}),
      credentials: 'include',
      signal: options?.signal,
    })
  },
  put: async <TResponse>(
    url: string,
    body?: unknown,
    options?: RequestOptions
  ) => {
    return requestJson<TResponse>(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
      body: JSON.stringify(body ?? {}),
      credentials: 'include',
      signal: options?.signal,
    })
  },
  putForm: async <TResponse>(
    url: string,
    body: FormData,
    options?: RequestOptions
  ) => {
    return requestJson<TResponse>(url, {
      method: 'PUT',
      body,
      credentials: 'include',
      signal: options?.signal,
      headers: options?.headers,
    })
  },
  patch: async <TResponse>(
    url: string,
    body?: unknown,
    options?: RequestOptions
  ) => {
    return requestJson<TResponse>(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
      body: JSON.stringify(body ?? {}),
      credentials: 'include',
      signal: options?.signal,
    })
  },
  patchForm: async <TResponse>(
    url: string,
    body: FormData,
    options?: RequestOptions
  ) => {
    return requestJson<TResponse>(url, {
      method: 'PATCH',
      body,
      credentials: 'include',
      signal: options?.signal,
      headers: options?.headers,
    })
  },
  delete: async <TResponse>(url: string, options?: RequestOptions) => {
    return requestJson<TResponse>(url, {
      method: 'DELETE',
      credentials: 'include',
      signal: options?.signal,
      headers: options?.headers,
    })
  },
}

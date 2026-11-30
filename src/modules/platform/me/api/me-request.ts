import { env } from '@/app/config/env'
import { ApiError, type ApiErrorMeta } from '@/core/api/api-error'
import { tokenStorage } from '@/core/auth/token'

function apiUrl(path: string): string {
  return `${env.apiBaseUrl}/api/v1${path}`
}

async function parseError(res: Response): Promise<ApiError> {
  let message = `HTTP ${res.status}`
  let code: string | undefined
  let meta: ApiErrorMeta | undefined
  try {
    const data = (await res.json()) as {
      detail?: unknown
      code?: unknown
      message?: unknown
      meta?: unknown
    }
    if (data && typeof data === 'object') {
      if (typeof data.code === 'string') code = data.code
      // e.g. `identity_conflict`: which sign-in field clashed, so the form can say so.
      if (data.meta && typeof data.meta === 'object')
        meta = data.meta as ApiErrorMeta
      const d = data.detail
      if (typeof d === 'string' && d.trim()) message = d
      else if (
        Array.isArray(d) &&
        d.length &&
        (d[0] as { msg?: string })?.msg
      ) {
        message = String((d[0] as { msg?: string }).msg)
      } else if (typeof data.message === 'string' && data.message.trim()) {
        message = data.message
      }
    }
  } catch {
    // non-JSON body — keep the status-based message
  }
  return new ApiError(message, res.status, message, code, undefined, meta)
}

async function sendSensitive<T>(
  method: 'POST' | 'PUT',
  path: string,
  body: unknown,
  options?: { headers?: Record<string, string> }
): Promise<T> {
  const token = tokenStorage.getAccessToken()
  const res = await fetch(apiUrl(path), {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
    body: JSON.stringify(body ?? {}),
  })
  if (!res.ok) throw await parseError(res)
  if (res.status === 204 || res.status === 205) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/**
 * POST to an endpoint that re-verifies the current password and uses `401` as a
 * DOMAIN signal ("wrong current password"), NOT a session-expiry signal — so the
 * shared fetcher's 401 → refresh → redirect-to-login path is wrong for it. This
 * throws an {@link ApiError} carrying the real status (401/400/409/429/…), and the
 * body's `meta` when there is one, for the caller to map to a specific message.
 *
 * A Bearer token is attached when present (harmless for the PUBLIC verify route).
 */
export function postSensitive<T>(
  path: string,
  body: unknown,
  options?: { headers?: Record<string, string> }
): Promise<T> {
  return sendSensitive<T>('POST', path, body, options)
}

/** {@link postSensitive} as a PUT — `PUT /me/username` re-verifies the password too. */
export function putSensitive<T>(path: string, body: unknown): Promise<T> {
  return sendSensitive<T>('PUT', path, body)
}

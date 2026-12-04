

import { env } from '@/app/config/env'
import { tokenStorage } from '@/core/auth/token'

export interface NotificationEvent {
  type: string
  [key: string]: unknown
}


export class NotificationStreamError extends Error {
  readonly status: number
  readonly permanent: boolean

  constructor(status: number) {
    super(`Stream failed: ${status}`)
    this.name = 'NotificationStreamError'
    this.status = status
    // 4xx is the server rejecting the request itself; only 408 (timeout) and 429 (throttled)
    // are worth another attempt.
    this.permanent =
      status >= 400 && status < 500 && status !== 408 && status !== 429
  }
}

export interface NotificationStreamOptions {
  onEvent: (event: NotificationEvent) => void
  onError?: (err: unknown) => void
  branchId?: string
  signal?: AbortSignal
}

export async function openNotificationStream({
  onEvent,
  onError,
  branchId,
  signal,
}: NotificationStreamOptions): Promise<void> {
  const token = tokenStorage.getAccessToken()
  if (!token) {
    onError?.(new Error('Not authenticated'))
    return
  }
  const qs = branchId ? `?branch_id=${encodeURIComponent(branchId)}` : ''
  const url = `${env.apiBaseUrl}/api/v1/notifications/stream${qs}`

  // Guarded: the caller does `void openNotificationStream(...)`, so a `fetch` rejection —
  // backend down, wifi drop — would otherwise escape as an unhandled rejection instead of
  // reaching `onError`, where the reconnect decision is made.
  let res: Response
  try {
    res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'text/event-stream',
      },
      signal,
    })
  } catch (err) {
    onError?.(err instanceof Error ? err : new Error('Stream connect failed'))
    return
  }
  if (!res.ok || !res.body) {
    onError?.(new NotificationStreamError(res.status))
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      // SSE event delimiter is a blank line.
      let delim = buffer.indexOf('\n\n')
      while (delim !== -1) {
        const rawEvent = buffer.slice(0, delim)
        buffer = buffer.slice(delim + 2)
        const dataLine = rawEvent.split('\n').find((l) => l.startsWith('data:'))
        if (dataLine) {
          const json = dataLine.slice(5).trim()
          if (json) {
            try {
              onEvent(JSON.parse(json) as NotificationEvent)
            } catch {
              // ignore malformed
            }
          }
        }
        delim = buffer.indexOf('\n\n')
      }
    }
  } catch (err) {
    if ((err as { name?: string })?.name !== 'AbortError') {
      onError?.(err)
    }
  }
}

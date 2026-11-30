import { type ReactNode, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { authStore } from '@/core/auth/auth-store'
import { useNotificationStore } from './notification-store'

import {
  type NotificationEvent,
  NotificationStreamError,
  openNotificationStream,
} from './notification-stream'

/**
 * The toast an event raises. The starter has no event producers, so every type is "an update";
 * add a `case` per `type` as features start emitting, and translate the title with `i18n.t`
 * (the fallback below is hard-coded English on purpose — it is the "type this build does not know"
 * path, the same as `notificationTitle` in the notifications module).
 */
function describe(_event: NotificationEvent): {
  title: string
  description?: string
} {
  return { title: 'Update received' }
}

/**
 * Event types that update a screen but never deserve a toast — the change is already visible
 * where the person is looking. Add a type here when its handler below refetches a query.
 */
const SILENT_EVENTS = new Set<string>()

export function NotificationStreamProvider({
  children,
}: {
  children: ReactNode
}) {
  const isAuthenticated = authStore((s) => s.isAuthenticated)
  const push = useNotificationStore((s) => s.push)

  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const retryDelayRef = useRef(2000)

  useEffect(() => {
    if (!isAuthenticated) return
    const controller = new AbortController()
    retryDelayRef.current = 2000

    function connect() {
      void openNotificationStream({
        signal: controller.signal,
        onEvent: (event) => {
          retryDelayRef.current = 2000
          push(event)
          if (!SILENT_EVENTS.has(event.type)) {
            const desc = describe(event)
            toast.info(desc.title, { description: desc.description })
          }
          // Cross-invalidate here so the relevant screens refetch: take `useQueryClient()`, then
          // `void qc.invalidateQueries({ queryKey: someKeys.all })` for the event's `type`. Use
          // the module's own key factory, not a retyped literal — TanStack reports nothing when an
          // invalidation matches zero queries, so a drifted array is a refetch that silently never
          // happens.
        },
        onError: (err) => {
          if (controller.signal.aborted) return
          // A permanent rejection (route missing, permission denied) can never be fixed by
          // reconnecting. Everything else — a dropped connection, a backend restart — gets an
          // exponentially backed-off retry, capped at 30s.
          if (err instanceof NotificationStreamError && err.permanent) return
          const delay = retryDelayRef.current
          retryDelayRef.current = Math.min(delay * 2, 30_000)
          retryTimeoutRef.current = setTimeout(connect, delay)
        },
      })
    }

    connect()

    return () => {
      controller.abort()
      if (retryTimeoutRef.current !== null) {
        clearTimeout(retryTimeoutRef.current)
        retryTimeoutRef.current = null
      }
    }
  }, [isAuthenticated, push])

  return <>{children}</>
}

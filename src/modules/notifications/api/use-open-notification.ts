import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import { notificationHref } from '../model/notification-titles'
import {
  type PlatformNotification,
  useMarkNotificationReadMutation,
} from './queries'

/**
 * Opening a notification: follow its in-app link and mark it read. Returns a handler that says
 * whether it went anywhere, so a caller (the bell popover) can close itself only when it did.
 * A notification with no usable link is not a button at all — callers render it as plain text —
 * but the handler tolerates one anyway rather than trust every caller to check.
 */
export function useOpenNotification(userId: string | undefined) {
  const navigate = useNavigate()
  const { mutate: markRead } = useMarkNotificationReadMutation(userId)

  return useCallback(
    (notification: PlatformNotification): boolean => {
      const href = notificationHref(notification.link)
      if (!href) return false
      if (!notification.read_at) markRead(notification.id)
      void navigate({ href })
      return true
    },
    [navigate, markRead]
  )
}

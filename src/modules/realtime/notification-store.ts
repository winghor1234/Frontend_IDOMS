import { create } from 'zustand'

import type { NotificationEvent } from './notification-stream'

export interface NotificationRecord {
  id: string
  event: NotificationEvent
  receivedAt: number
  read: boolean
}

interface NotificationState {
  items: NotificationRecord[]
  unreadCount: number
  push: (event: NotificationEvent) => void
  markAllRead: () => void
  clear: () => void
}

let counter = 0

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  unreadCount: 0,
  push: (event) =>
    set((s) => {
      counter += 1
      const record: NotificationRecord = {
        id: `n-${Date.now()}-${counter}`,
        event,
        receivedAt: Date.now(),
        read: false,
      }
      return {
        items: [record, ...s.items].slice(0, 100),
        unreadCount: s.unreadCount + 1,
      }
    }),
  markAllRead: () =>
    set((s) => ({
      unreadCount: 0,
      items: s.items.map((i) => ({ ...i, read: true })),
    })),
  clear: () => set({ items: [], unreadCount: 0 }),
}))

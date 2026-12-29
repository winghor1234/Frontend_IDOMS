export const en = {
  modules: {
    notifications: {
      title: 'Notifications',
      unread: '{{n}} unread',
      caughtUp: 'You are all caught up.',
      markAllRead: 'Mark all read',
      allDone: 'All caught up',
      failed: 'Failed',
      tabs: {
        all: 'All ({{n}})',
        unread: 'Unread ({{n}})',
        read: 'Read ({{n}})',
      },
      empty: {
        allTitle: 'No notifications yet',
        unreadTitle: 'Inbox zero',
        readTitle: 'Nothing read yet',
        unreadDesc: 'There is nothing new to do right now.',
        otherDesc: 'Notifications you read will appear here.',
      },
      row: {
        new: 'New',
        alreadyRead: 'Already read',
        read: 'Read',
        markRead: 'Mark as read',
      },
    },
  },
}

export type NotificationsI18nBundle = typeof en

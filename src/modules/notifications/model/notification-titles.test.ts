import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import { notificationHref, notificationTitle } from './notification-titles'

/** Echoes the key, so a test can tell which translation was asked for. */
const t = ((key: string) => `t:${key}`) as unknown as TFunction

describe('notificationTitle', () => {
  // The starter ships no localised types, so the server's sentence is what every row shows. When a
  // feature adds a row to `TITLES`, pin it here: the type in, `t:<its key>` out.
  it('shows the server title for a type the portal has no bundle for', () => {
    expect(
      notificationTitle(
        { type: 'example.thing.happened', title: 'Something happened' },
        t
      )
    ).toBe('Something happened')
  })

  it.each(['constructor', 'toString', '__proto__', ''])(
    'never mistakes %j for a known type',
    (type) => {
      expect(notificationTitle({ type, title: 'Server title' }, t)).toBe(
        'Server title'
      )
    }
  )
})

describe('notificationHref', () => {
  it('follows a root-relative in-app path', () => {
    expect(notificationHref('/notifications')).toBe('/notifications')
    expect(notificationHref('/platform/users/7')).toBe('/platform/users/7')
  })

  it('has nothing to follow without a link', () => {
    expect(notificationHref(null)).toBeNull()
    expect(notificationHref(undefined)).toBeNull()
    expect(notificationHref('')).toBeNull()
  })

  it.each([
    'https://evil.example/phish',
    '//evil.example/phish',
    'javascript:alert(1)',
    'platform/users',
  ])('refuses %s — only same-app paths are followed', (link) => {
    expect(notificationHref(link)).toBeNull()
  })
})

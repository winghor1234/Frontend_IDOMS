import { describe, expect, it } from 'vitest'

import {
  signInIdsLine,
  userInitials,
  userLabel,
  userLabelOrHandle,
  usernameHandle,
} from '../user-label'

describe('userLabel', () => {
  it('prefers the name, then the username, then the email', () => {
    expect(userLabel({ name: 'Noy', username: 'noy.k', email: 'n@x.la' })).toBe(
      'Noy'
    )
    expect(userLabel({ name: null, username: 'noy.k', email: 'n@x.la' })).toBe(
      'noy.k'
    )
    expect(userLabel({ name: null, username: null, email: 'n@x.la' })).toBe(
      'n@x.la'
    )
  })

  it('treats a blank name as missing — a whitespace name is not a label', () => {
    expect(userLabel({ name: '   ', username: 'noy.k', email: null })).toBe(
      'noy.k'
    )
  })

  it('never throws on a username-only account or a missing row', () => {
    expect(userLabel({ name: null, username: null, email: null })).toBe('')
    expect(userLabel(null, '—')).toBe('—')
    expect(userLabel(undefined)).toBe('')
  })
})

describe('userInitials', () => {
  it('takes two letters of the label, upper-cased', () => {
    expect(userInitials({ name: null, username: 'noy.k', email: null })).toBe(
      'NO'
    )
  })

  it('falls back to "?" rather than an empty avatar', () => {
    expect(userInitials({ name: null, username: null, email: null })).toBe('?')
  })
})

describe('usernameHandle', () => {
  it('prefixes @, and is null without a username', () => {
    expect(usernameHandle('noy.k')).toBe('@noy.k')
    expect(usernameHandle(null)).toBeNull()
    expect(usernameHandle('')).toBeNull()
  })
})

describe('signInIdsLine', () => {
  it('lists the username handle and the email under a name', () => {
    expect(
      signInIdsLine({ name: 'Noy', username: 'noy.k', email: 'n@x.la' })
    ).toBe('@noy.k · n@x.la')
    expect(signInIdsLine({ name: 'Noy', username: 'noy.k', email: null })).toBe(
      '@noy.k'
    )
  })

  it('drops the ID the label already shows when there is no name', () => {
    expect(
      signInIdsLine({ name: null, username: 'noy.k', email: 'n@x.la' })
    ).toBe('n@x.la')
    expect(signInIdsLine({ name: ' ', username: null, email: 'n@x.la' })).toBe(
      ''
    )
  })
})

describe('userLabelOrHandle', () => {
  it('prefers the name, then the @username, then the email', () => {
    expect(
      userLabelOrHandle({ name: 'Noy', username: 'noy.k', email: 'n@x.la' })
    ).toBe('Noy')
    expect(
      userLabelOrHandle({ name: ' ', username: 'noy.k', email: 'n@x.la' })
    ).toBe('@noy.k')
    expect(
      userLabelOrHandle({ name: null, username: null, email: 'n@x.la' })
    ).toBe('n@x.la')
  })

  it('labels a username-only member that list views used to leave blank', () => {
    expect(
      userLabelOrHandle({ name: null, username: 'noy.k', email: null })
    ).toBe('@noy.k')
  })

  it('falls back to the caller’s default when nothing is known', () => {
    expect(userLabelOrHandle({ name: null, email: null })).toBe('')
    expect(userLabelOrHandle(null, '—')).toBe('—')
  })
})

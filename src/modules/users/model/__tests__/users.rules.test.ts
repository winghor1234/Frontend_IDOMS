import { describe, expect, it } from 'vitest'
import type { Member } from '../types'
import { parseUserDetailSearch, parseUserListSearch } from '../types'
import {
  accountPatch,
  detailAction,
  draftOf,
  EMPTY_DRAFT,
  invitePayload,
  rowAction,
  shownStatus,
  statusLock,
  userProblems,
} from '../users.rules'

const member = (over: Partial<Member> = {}): Member => ({
  id: '10',
  email: 'a@b.la',
  username: 'somchai',
  name: 'Somchai',
  phone: null,
  avatar_url: null,
  status: 'ACTIVE',
  last_login_at: null,
  mfa_enabled: false,
  must_change_password: false,
  can_manage_credentials: true,
  member_id: '1',
  role: null,
  role_id: '5',
  is_owner: false,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  invited_at: '2026-01-01T00:00:00Z',
  invitation_expires_at: null,
  accepted_at: '2026-01-01T00:00:00Z',
  last_active_at: null,
  staff_id: null,
  staff_title: null,
  staff_note: null,
  unit: null,
  branch: null,
  status_reason: null,
  ...over,
})

const now = new Date('2026-06-01T00:00:00Z')

describe('shownStatus', () => {
  it('splits a pending invite by expiry', () => {
    const live = member({
      status: 'PENDING',
      invitation_expires_at: '2026-07-01T00:00:00Z',
    })
    const old = member({
      status: 'PENDING',
      invitation_expires_at: '2026-05-01T00:00:00Z',
    })
    expect(shownStatus(live, now)).toBe('invited')
    expect(shownStatus(old, now)).toBe('inviteExpired')
  })
  it('lower-cases the other statuses', () => {
    expect(shownStatus(member({ status: 'SUSPENDED' }), now)).toBe('suspended')
  })
})

describe('row / detail actions', () => {
  it('picks the next step per status', () => {
    expect(rowAction(member({ status: 'PENDING' }))).toBe('resend')
    expect(rowAction(member({ status: 'SUSPENDED' }))).toBe('lift')
    expect(rowAction(member({ status: 'INACTIVE' }))).toBe('activate')
    expect(rowAction(member())).toBe('open')
  })
  it('never offers deactivate for yourself or the owner', () => {
    expect(detailAction(member(), '99')).toBe('deactivate')
    expect(detailAction(member(), '10')).toBe('reset')
    expect(detailAction(member({ is_owner: true }), '99')).toBe('reset')
    expect(statusLock(member({ is_owner: true }), '99')).toBe('owner')
  })
})

describe('userProblems', () => {
  const ok = { ...draftOf(member()), unit: '' as const }
  it('accepts a complete draft', () => {
    expect(userProblems(ok, { creating: false, usernameTaken: false })).toEqual(
      []
    )
  })
  it('lists missing fields in order', () => {
    expect(
      userProblems(EMPTY_DRAFT, { creating: true, usernameTaken: false })
    ).toEqual(['name', 'username', 'contact', 'role', 'linkEmail'])
  })
  it('checks the password only when the admin sets one', () => {
    const d = {
      ...ok,
      method: 'password' as const,
      password: 'short',
      password2: 'short',
    }
    expect(userProblems(d, { creating: true, usernameTaken: false })).toEqual([
      'password',
    ])
    expect(userProblems(d, { creating: false, usernameTaken: false })).toEqual(
      []
    )
  })
  it('flags a taken username and a bad email', () => {
    const d = { ...ok, email: 'nope' }
    expect(userProblems(d, { creating: false, usernameTaken: true })).toEqual([
      'usernameTaken',
      'emailFormat',
    ])
  })
})

describe('payloads', () => {
  it('builds a link invite or a password invite', () => {
    const d = draftOf(member())
    expect(invitePayload(d)).toMatchObject({
      credential: 'invite',
      send_email: true,
    })
    expect(
      invitePayload({ ...d, method: 'password', password: 'Password123' })
    ).toMatchObject({ credential: 'password', must_change_password: true })
  })
  it('patches only changed account fields', () => {
    const base = draftOf(member())
    expect(
      accountPatch(base, { ...base, phone: ' 020 ', unit: 'FINANCE' })
    ).toEqual({
      phone: '020',
    })
  })
})

describe('search parsing', () => {
  it('drops defaults and junk', () => {
    expect(
      parseUserListSearch({ tab: 'all', page: '0', attention: 'x', q: ' ' })
    ).toEqual({
      tab: undefined,
      q: undefined,
      role: undefined,
      attention: undefined,
      page: undefined,
    })
    expect(parseUserListSearch({ tab: 'pending', page: '2' })).toMatchObject({
      tab: 'pending',
      page: 2,
    })
    expect(parseUserDetailSearch({ tab: 'security' })).toEqual({
      tab: 'security',
    })
  })
})

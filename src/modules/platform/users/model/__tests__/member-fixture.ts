import type { PlatformMember } from '../../api/types'

/**
 * An accepted member with both sign-in IDs whom the viewer manages — each test overrides only
 * what its case is about (no email, pending, not managed, …).
 */
export function makeMember(
  overrides: Partial<PlatformMember> = {}
): PlatformMember {
  return {
    id: '42',
    email: 'noy@shop.la',
    username: 'noy.k',
    name: 'Noy',
    phone: null,
    avatar_url: null,
    status: 'ACTIVE',
    last_login_at: null,
    mfa_enabled: false,
    must_change_password: false,
    can_manage_credentials: true,
    member_id: '7',
    role: { id: '3', name: 'Member', is_system: true },
    is_owner: false,
    created_at: '2026-09-01T00:00:00.000Z',
    updated_at: '2026-09-01T00:00:00.000Z',
    invited_at: '2026-09-01T00:00:00.000Z',
    invited_by_id: null,
    invitation_expires_at: null,
    accepted_at: '2026-09-02T00:00:00.000Z',
    role_expires_at: null,
    last_active_at: null,
    staff_id: null,
    staff_title: null,
    staff_note: null,
    barcode: null,
    has_badge: false,
    ...overrides,
  }
}

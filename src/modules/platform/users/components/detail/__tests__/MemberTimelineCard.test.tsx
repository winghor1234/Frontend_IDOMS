import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { PlatformMember } from '@/modules/platform/users/api/types'

import { MemberTimelineCard } from '../MemberTimelineCard'

// Partial: `formatDate`'s import chain initialises the real i18n instance on load.
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}))

const member = (over: Partial<PlatformMember> = {}): PlatformMember =>
  ({
    id: '7',
    member_id: '12',
    name: null,
    username: 'noy.k',
    email: null,
    is_owner: false,
    invited_at: '2026-09-20T03:00:00Z',
    invitation_expires_at: null,
    accepted_at: null,
    last_login_at: null,
    role_expires_at: null,
    ...over,
  }) as PlatformMember

const INVITED = 'users.detail.timeline.invitedEvent'
const ADDED = 'users.detail.timeline.addedEvent'

/**
 * The card used to say "Invitation sent" at `invited_at` for EVERY member — including people
 * given a password at creation, owners and imports, none of whom were sent anything.
 */
describe('MemberTimelineCard — how the member got here', () => {
  it('says "Invited" for a member still pending', () => {
    render(
      <MemberTimelineCard
        member={member({ invitation_expires_at: '2026-09-27T03:00:00Z' })}
      />
    )
    expect(screen.getByText(INVITED)).toBeInTheDocument()
    expect(screen.queryByText(ADDED)).toBeNull()
  })

  it('says "Added to the team" once accepted — a password member was never invited', () => {
    // A "Set a password now" member: accepted at creation, no invitation ever issued.
    render(
      <MemberTimelineCard
        member={member({ accepted_at: '2026-09-20T03:00:00Z' })}
      />
    )
    expect(screen.getByText(ADDED)).toBeInTheDocument()
    expect(
      screen.getByText('users.detail.timeline.joinedEvent')
    ).toBeInTheDocument()
    expect(screen.queryByText(INVITED)).toBeNull()
  })
})

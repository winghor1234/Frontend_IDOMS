import {
  KeyRound,
  Mail,
  MailCheck,
  Monitor,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'

import { StatusTile } from '@/modules/platform/me/components/status-tile'

interface OverviewStatusTilesProps {
  twoFactorOn: boolean
  recoveryRemaining: number
  /** False for a username-only account — nothing for "Forgot password" to mail. */
  hasEmail: boolean
  verified: boolean
  sessionCount: number
  activeKeyCount: number
  onNavigate: (tab: string) => void
}

/** The at-a-glance row under the security checklist; each tile jumps to its tab. */
export function OverviewStatusTiles({
  twoFactorOn,
  recoveryRemaining,
  hasEmail,
  verified,
  sessionCount,
  activeKeyCount,
  onNavigate,
}: OverviewStatusTilesProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatusTile
        icon={twoFactorOn ? <ShieldCheck /> : <ShieldAlert />}
        label="Two-factor"
        value={twoFactorOn ? 'On' : 'Off'}
        hint={
          twoFactorOn
            ? `${recoveryRemaining} recovery code${recoveryRemaining === 1 ? '' : 's'} left`
            : 'Not protected'
        }
        tone={twoFactorOn ? 'good' : 'warn'}
        onClick={() => onNavigate('security')}
      />
      <StatusTile
        icon={verified ? <MailCheck /> : <Mail />}
        label="Email"
        value={hasEmail ? (verified ? 'Verified' : 'Unverified') : 'None'}
        hint={
          hasEmail
            ? verified
              ? undefined
              : 'Confirm your address'
            : 'Needed to reset your password'
        }
        tone={verified ? 'good' : 'warn'}
        onClick={() => onNavigate('profile')}
      />
      <StatusTile
        icon={<Monitor />}
        label="Active sessions"
        value={sessionCount || '—'}
        hint="Signed-in devices"
        tone="neutral"
        onClick={() => onNavigate('security')}
      />
      <StatusTile
        icon={<KeyRound />}
        label="API keys"
        value={activeKeyCount}
        hint="Programmatic access"
        tone="neutral"
        onClick={() => onNavigate('api-keys')}
      />
    </div>
  )
}

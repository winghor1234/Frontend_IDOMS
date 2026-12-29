import {
  KeyRound,
  Mail,
  MailCheck,
  Monitor,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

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
  const { t: k } = useTranslation(undefined, {
    keyPrefix: 'modules.me.overview.tiles',
  })
  const { t: c } = useTranslation(undefined, { keyPrefix: 'modules.me.common' })
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatusTile
        icon={twoFactorOn ? <ShieldCheck /> : <ShieldAlert />}
        label={k('mfa')}
        value={twoFactorOn ? c('on') : c('off')}
        hint={
          twoFactorOn
            ? k('codesLeft', { n: recoveryRemaining })
            : k('notProtected')
        }
        tone={twoFactorOn ? 'good' : 'warn'}
        onClick={() => onNavigate('security')}
      />
      <StatusTile
        icon={verified ? <MailCheck /> : <Mail />}
        label={k('email')}
        value={
          hasEmail ? (verified ? c('verified') : c('unverified')) : k('none')
        }
        hint={hasEmail ? (verified ? undefined : k('confirm')) : k('needed')}
        tone={verified ? 'good' : 'warn'}
        onClick={() => onNavigate('profile')}
      />
      <StatusTile
        icon={<Monitor />}
        label={k('sessions')}
        value={sessionCount || '—'}
        hint={k('sessionsHint')}
        tone="neutral"
        onClick={() => onNavigate('security')}
      />
      <StatusTile
        icon={<KeyRound />}
        label={k('apiKeys')}
        value={activeKeyCount}
        hint={k('apiKeysHint')}
        tone="neutral"
        onClick={() => onNavigate('api-keys')}
      />
    </div>
  )
}

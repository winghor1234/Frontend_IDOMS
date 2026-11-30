import { KeyRound, Lock, ShieldAlert, ShieldCheck } from 'lucide-react'
import { authStore } from '@/core/auth/auth-store'
import { cn } from '@/core/utils/cn'
import {
  useApiKeysQuery,
  useMfaStatusQuery,
  useSessionsQuery,
} from '@/modules/platform/me/api/queries'
import {
  type ChecklistItem,
  OverviewChecklist,
} from '@/modules/platform/me/components/overview-checklist'
import { OverviewStatusTiles } from '@/modules/platform/me/components/overview-status-tiles'
import type { StatusTone } from '@/modules/platform/me/components/status-tile'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent } from '@/shared/components/ui/card'

/** Fewer than this many unused recovery codes flips the checklist to a warning. */
const LOW_RECOVERY_CODES = 3

export function OverviewSection({
  onNavigate,
}: {
  onNavigate: (tab: string) => void
}) {
  const user = authStore((s) => s.user)
  const { data: mfa } = useMfaStatusQuery()
  const { data: sessions } = useSessionsQuery()
  const { data: apiKeys } = useApiKeysQuery()

  const twoFactorOn = mfa?.enabled ?? false
  const verified = Boolean(user?.email_verified_at)
  const recoveryRemaining = mfa?.recovery_codes_remaining ?? 0
  const sessionCount = sessions?.active_count ?? 0
  const activeKeyCount = apiKeys?.filter((k) => !k.revoked_at).length ?? 0

  // Posture is scored on the two protections every account should have.
  const score = [twoFactorOn, verified].filter(Boolean).length
  const posture =
    score === 2
      ? {
          label: 'Strong',
          tone: 'good' as StatusTone,
          icon: ShieldCheck,
          note: 'Your account has the key protections in place.',
        }
      : score === 1
        ? {
            label: 'Could be stronger',
            tone: 'warn' as StatusTone,
            icon: ShieldAlert,
            note: 'A quick step or two will harden your account.',
          }
        : {
            label: 'Needs attention',
            tone: 'danger' as StatusTone,
            icon: ShieldAlert,
            note: 'Add these protections to secure your account.',
          }

  const checklist: ChecklistItem[] = [
    {
      key: 'mfa',
      done: twoFactorOn,
      title: 'Two-factor authentication',
      description: twoFactorOn
        ? 'An authenticator code is required at sign-in.'
        : 'Add a second step at sign-in to block account takeover.',
      action: twoFactorOn
        ? { label: 'Manage', onClick: () => onNavigate('security') }
        : { label: 'Set up', onClick: () => onNavigate('security') },
    },
    // No email at all is a different gap from an unconfirmed one: "Forgot password" has
    // nowhere to send its link, so only a manager could reset this password.
    user?.email
      ? {
          key: 'email',
          done: verified,
          title: 'Verified email address',
          description: verified
            ? 'Your sign-in email is confirmed.'
            : 'Confirm your email so account recovery can reach you.',
          action: verified
            ? undefined
            : { label: 'Review', onClick: () => onNavigate('profile') },
        }
      : {
          key: 'email',
          done: false,
          title: 'Add an email to reset your password yourself',
          description:
            'Without one, only your manager can reset your password.',
          action: { label: 'Add email', onClick: () => onNavigate('profile') },
        },
    ...(twoFactorOn
      ? [
          {
            key: 'recovery',
            done: recoveryRemaining > LOW_RECOVERY_CODES,
            title: 'Recovery codes',
            description:
              recoveryRemaining > 0
                ? `${recoveryRemaining} unused code${recoveryRemaining === 1 ? '' : 's'} left for when you lose your device.`
                : 'No recovery codes left — generate a new set.',
            action: {
              label: 'Regenerate',
              onClick: () => onNavigate('security'),
            },
          } satisfies ChecklistItem,
        ]
      : []),
  ]

  const PostureIcon = posture.icon
  const postureToneClass: Record<StatusTone, string> = {
    good: 'bg-success/10 text-success',
    warn: 'bg-warning/10 text-warning',
    danger: 'bg-destructive/10 text-destructive',
    neutral: 'bg-primary/10 text-primary',
  }

  return (
    <div className="space-y-4">
      {/* Security posture + recommended actions */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-start">
            <div className="flex items-start gap-4 md:w-64 md:shrink-0">
              <span
                className={cn(
                  'flex size-12 shrink-0 items-center justify-center rounded-xl [&>svg]:size-6',
                  postureToneClass[posture.tone]
                )}
                aria-hidden
              >
                <PostureIcon />
              </span>
              <div className="space-y-1">
                <p className="text-eyebrow">Account security</p>
                <p className="font-semibold text-xl tracking-tight">
                  {posture.label}
                </p>
                <p className="text-pretty text-muted-foreground text-xs">
                  {posture.note}
                </p>
              </div>
            </div>

            <OverviewChecklist items={checklist} />
          </div>
        </CardContent>
      </Card>

      <OverviewStatusTiles
        twoFactorOn={twoFactorOn}
        recoveryRemaining={recoveryRemaining}
        hasEmail={Boolean(user?.email)}
        verified={verified}
        sessionCount={sessionCount}
        activeKeyCount={activeKeyCount}
        onNavigate={onNavigate}
      />

      {/* Quick actions for tasks that aren't a posture item */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onNavigate('security')}
        >
          <Lock className="mr-1.5 size-3.5" />
          Change password
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onNavigate('api-keys')}
        >
          <KeyRound className="mr-1.5 size-3.5" />
          Create API key
        </Button>
      </div>
    </div>
  )
}

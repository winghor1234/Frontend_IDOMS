import { MonitorSmartphone, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { cn } from '@/core/utils/cn'
import {
  useRevokeOtherSessionsMutation,
  useRevokeSessionMutation,
} from '@/modules/platform/me/api/mutations'
import {
  type SessionScope,
  useSessionsQuery,
} from '@/modules/platform/me/api/queries'
import type { Session } from '@/modules/platform/me/api/types'
import { CurrentSessionPanel } from '@/modules/platform/me/components/sessions/current-session-panel'
import { SessionDetailDialog } from '@/modules/platform/me/components/sessions/session-detail-dialog'
import { SessionRow } from '@/modules/platform/me/components/sessions/session-row'
import { ConfirmDialog } from '@/shared/components/feedback/confirm-dialog'
import { SectionCard } from '@/shared/components/layout/section-card'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'

const SCOPES: Array<{ value: SessionScope; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'all', label: 'History' },
]

/** Segmented switch between the device list and the sign-in history. */
function ScopeSwitch({
  value,
  onChange,
}: {
  value: SessionScope
  onChange: (value: SessionScope) => void
}) {
  return (
    <div
      className="inline-flex rounded-lg bg-muted p-0.5"
      role="tablist"
      aria-label="Session view"
    >
      {SCOPES.map((scope) => (
        <button
          key={scope.value}
          type="button"
          role="tab"
          aria-selected={value === scope.value}
          onClick={() => onChange(scope.value)}
          className={cn(
            'rounded-md px-3 py-1 font-medium text-xs transition-colors',
            value === scope.value
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {scope.label}
        </button>
      ))}
    </div>
  )
}

function LoadingRows() {
  return (
    <ul className="divide-y border-t">
      {[0, 1].map((i) => (
        <li key={i} className="flex items-center gap-3 px-4 py-3 sm:px-6">
          <Skeleton className="size-9 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-64" />
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * "Active sessions" — every device signed in to the account, what each one is, and
 * where it connected from.
 *
 * The shape follows how someone actually audits this: their own device first and
 * spelled out in full, then the others as scannable rows (device · IP · place · when),
 * with the complete record one click away. `History` widens the same list to sessions
 * that have already ended, because "I don't recognize that one" is often only
 * noticeable after the fact.
 */
export function SessionsSection() {
  const [scope, setScope] = useState<SessionScope>('active')
  const { data, isLoading } = useSessionsQuery(scope)
  const revoke = useRevokeSessionMutation()
  const revokeOthers = useRevokeOtherSessionsMutation()
  const [othersOpen, setOthersOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  const sessions = useMemo(() => data?.items ?? [], [data])
  const current = sessions.find((s) => s.is_current) ?? null
  const others = sessions.filter((s) => !s.is_current)
  const otherActive = others.filter((s) => s.status === 'ACTIVE').length
  const suspicious = sessions.filter(
    (s) => s.is_suspicious && s.status === 'ACTIVE'
  ).length
  const detail: Session | null = sessions.find((s) => s.id === detailId) ?? null

  async function handleRevoke(id: string) {
    try {
      await revoke.mutateAsync(id)
      setDetailId((open) => (open === id ? null : open))
      toast.success('Signed out that device')
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : 'Could not sign out that device'
      )
    }
  }

  return (
    <SectionCard
      icon={<MonitorSmartphone />}
      title="Active sessions"
      description="Every device signed in to your account, where it connected from, and when it was last used."
      action={
        <div className="flex items-center gap-2">
          <ScopeSwitch value={scope} onChange={setScope} />
          {otherActive > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOthersOpen(true)}
            >
              Sign out others
            </Button>
          )}
        </div>
      }
      contentClassName="p-0 sm:p-0"
    >
      {suspicious > 0 && (
        <div className="mx-4 mb-4 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm sm:mx-6">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <p className="text-pretty">
            <span className="font-medium">
              {suspicious === 1
                ? 'One session looks unusual.'
                : `${suspicious} sessions look unusual.`}
            </span>{' '}
            <span className="text-muted-foreground">
              They have been used from a different browser than the one they
              signed in with. If that was not you, sign them out and change your
              password.
            </span>
          </p>
        </div>
      )}

      {current && scope === 'active' && (
        <div className="px-4 pb-4 sm:px-6">
          <CurrentSessionPanel
            session={current}
            onDetails={() => setDetailId(current.id)}
          />
        </div>
      )}

      {isLoading ? (
        <LoadingRows />
      ) : sessions.length === 0 ? (
        <p className="px-4 pb-6 text-muted-foreground text-sm sm:px-6">
          {scope === 'all'
            ? 'No sign-ins recorded yet.'
            : 'No active sessions.'}
        </p>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 border-t px-4 pt-4 pb-2 sm:px-6">
            <p className="text-eyebrow">
              {scope === 'all'
                ? `Sign-in history · ${sessions.length}`
                : otherActive === 0
                  ? 'No other devices'
                  : `Other devices · ${otherActive}`}
            </p>
          </div>
          <ul className="divide-y border-t">
            {(scope === 'all' ? sessions : others).map((s) => (
              <SessionRow
                key={s.id}
                session={s}
                showStatus={scope === 'all'}
                onDetails={() => setDetailId(s.id)}
                onRevoke={() => handleRevoke(s.id)}
                revoking={revoke.isPending}
              />
            ))}
          </ul>
        </>
      )}

      <SessionDetailDialog
        session={detail}
        open={!!detail}
        onOpenChange={(open) => !open && setDetailId(null)}
        onRevoke={handleRevoke}
        revoking={revoke.isPending}
      />

      <ConfirmDialog
        open={othersOpen}
        onOpenChange={setOthersOpen}
        title="Sign out other sessions?"
        description="All devices except this one will be signed out immediately."
        confirmLabel="Sign out others"
        isLoading={revokeOthers.isPending}
        onConfirm={async () => {
          try {
            const res = await revokeOthers.mutateAsync()
            toast.success(
              res?.revoked_sessions
                ? `Signed out ${res.revoked_sessions} other ${res.revoked_sessions === 1 ? 'session' : 'sessions'}`
                : 'Other sessions signed out'
            )
            setOthersOpen(false)
          } catch (e) {
            toast.error(
              e instanceof Error
                ? e.message
                : 'Could not sign out other sessions'
            )
          }
        }}
      />
    </SectionCard>
  )
}
